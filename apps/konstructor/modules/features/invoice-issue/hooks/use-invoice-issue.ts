'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useAppDispatch, useAppSelector } from '@/modules/app';
import { selectCatalog } from '@/modules/entities/catalog';
import {
    buildOfRecord,
    isFinalVariantStage,
    selectVariantRecords,
    selectVariantStageOf,
} from '@/modules/entities/complect-variant';
import { useDealInvoices, type DealInvoice, type InvoiceGenerateResponse } from '@/modules/entities/deal-invoice';
// прямыми путями: сверку состава баррель счетов не отдаёт, она тянет каталог и строки документов
import { useCurrentSetResolver } from '@/modules/entities/deal-invoice/lib/hooks/use-current-set-resolver';
import { getInvoiceFreshness } from '@/modules/entities/deal-invoice/lib/is-invoice-current.util';
import { isRequisitesBlocker } from '@/modules/entities/offer-document';
import { findMainRow, rowSetActions, selectAlternativeSets, selectGeneralSet } from '@/modules/entities/row-set';
// прямым путём: баррель снапшота грузится на старте
import { useJournalInvoiceOwner } from '@/modules/entities/snapshot/lib/hooks/use-journal-invoice-owner';
import {
    issuedReturnPoint,
    ROUTE_KONSTRUCTOR,
    useFlowBusy,
    useInvoiceReturn,
    useKonstructorNavigation,
} from '@/modules/shared/lib/routing';
import { shouldMarkDefaultComposition } from '../lib/default-composition.util';
import { issuePlanHadBuild } from '../lib/express-baseline.util';
import { freeLtNote } from '../lib/free-lt-note.util';
import {
    canRevertChanges,
    currentTargetVariant,
    decideIssuePlan,
    hasDirtyVariantChoice,
    isCurrentVariantPlan,
    NEW_VARIANT_SUBMIT_LABEL,
    issueSubmitLabel,
    issueSubmittingLabel,
    revertsOnLeave,
    type DirtyVariantChoice,
    type InvoiceIssuePlanInput,
} from '../lib/invoice-issue-plan.util';
import {
    isAlternativeOrderKept,
    isChosenCompositionChanged,
    issueCancelCandidates,
    touchedUnpaidInvoices,
    type VariantInvoicesInput,
} from '../lib/issue-invoices.util';
import {
    cancelOnSubmit,
    isCancelOldChecked,
    NEW_VARIANT_KEEPS_INVOICES,
    variantUpdateWarning,
    type CancelOldMark,
} from '../lib/variant-update.util';
import {
    alternativeSetTitle,
    choiceKeyOf,
    effectiveChoice,
    hasSetsToChoose,
    initialSetsChoice,
    invoiceSetTitle,
    isNothingChosen,
    isSelectableSet,
    issuedSetsSelection,
    toggleAlternative,
    toggleGeneral,
    GENERAL_SET_TITLE,
} from '../lib/invoice-sets-choice.util';
import type { IssueRetry } from '../lib/issue-retry.util';
import { issuedFileLinks, manualCheckText, needsManualCheck } from '../lib/issued-result.util';
import { findMatchingVariant, type VariantCandidate } from '../lib/match-open-variant.util';
import { notifyIssued, notifyIssueFailedAfterLeave, notifyNumberNotSaved } from '../lib/notify-issued';
import { invoiceIssueErrorText } from '../lib/invoice-issue-error.util';
import type { InvoiceIssueMode } from '../model/invoice-issue-mode';
import {
    selectHasVariantSmart,
    selectInvoiceIssueBlocker,
    selectInvoiceOpenVariantId,
    selectWillCreateDealForInvoice,
} from '../model/invoice-issue.selectors';
import { issueInvoice } from '../model/issue-invoice.thunk';
import { useDealCreationError } from './use-deal-creation-error';
import { useIssueBaseline } from './use-issue-baseline';
import { useHeldWhile } from './use-held-while';
import { useIssueOptions } from './use-issue-options';

/**
 * Форма «Выставить счёт»: решение по сборке (первый вариант, как есть, новый
 * вариант), отмеченные наборы, параметры файла, прежние счета к аннулированию и
 * отправка. Страница ветвится по готовым флагам. Повтор после обрыва идёт той же
 * отправкой: план, вариант, дата и ключ операции прежние, второй вариант и второй
 * счёт не появляются.
 */
export interface UseInvoiceIssueParams {
    /** «Выставить ещё»: форма открывается заново на свежей сборке */
    onAgain: () => void;
    /** Счёт сделки или второй шаг экспресс-счёта: от него зависят только переходы */
    mode: InvoiceIssueMode;
}

export const useInvoiceIssue = ({ onAgain, mode }: UseInvoiceIssueParams) => {
    const dispatch = useAppDispatch();
    const nav = useKonstructorNavigation();
    // откуда пришли: туда ведёт «Назад», исходный шаг потока уходит и во вкладку «Счета»
    const ret = useInvoiceReturn();
    // базовая сборка сама смотрит на флаг экспресса: форма из вкладки ведёт себя так же
    const baseline = useIssueBaseline();

    const domain = useAppSelector(state => state.app.domain);
    const dealId = useAppSelector(state => state.app.dealId);
    const catalog = useAppSelector(selectCatalog);
    const general = useAppSelector(selectGeneralSet);
    const alternative = useAppSelector(selectAlternativeSets);
    const mainRow = findMainRow(general);
    const context = useAppSelector(state => state.rowSet.context);
    const variants = useAppSelector(state => state.complectVariant);
    // варианты другого периода отдела сервиса к этой сборке не относятся
    const periodRecords = useAppSelector(selectVariantRecords);
    const stageOf = useAppSelector(selectVariantStageOf);
    const hasVariantSmart = useAppSelector(selectHasVariantSmart);
    const openVariantSmartId = useAppSelector(selectInvoiceOpenVariantId);
    // экспресс-счёт ещё не выдан: план first и после записанного слепка (повтор после отказа)
    const isExpressActive = useAppSelector(state => state.app.expressInvoice);
    // экспресс-счёт из компании без сделки: сделку создаёт главная кнопка формы
    const willCreateDeal = useAppSelector(selectWillCreateDealForInvoice);

    const [chosenSets, setChoice] = useState(initialSetsChoice);
    // без наборов для сравнения выбирать не из чего: счёт идёт по основному блоку
    const choice = useMemo(() => effectiveChoice(chosenSets, alternative), [chosenSets, alternative]);
    const blocker = useAppSelector(state => selectInvoiceIssueBlocker(state, choice));
    // «аннулировать прежний» относится к счетам отмеченных наборов: выбор стал другим — отметка менеджера не действует
    const choiceKey = choiceKeyOf(choice, alternative);
    const [cancelMark, setCancelMark] = useState<CancelOldMark | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    // пока счёт выставляется, степпер никуда не уводит: уход откатил бы правки, сделанные уже не здесь
    useFlowBusy(isSubmitting);
    const [error, setError] = useState<string | null>(null);
    const shownError = useDealCreationError(error);
    const [result, setResult] = useState<InvoiceGenerateResponse | null>(null);
    const retryRef = useRef<IssueRetry | null>(null);
    const busyRef = useRef(false);
    const mountedRef = useRef(true);
    useEffect(() => {
        mountedRef.current = true;
        return () => {
            mountedRef.current = false;
        };
    }, []);

    // вариант без открытия: незавершённый вариант, равный живой сборке. Стадии идут из Битрикса:
    // пока их нет, сопоставлять нельзя (форма ждёт их в подготовке, при ошибке — новый вариант)
    const canMatch =
        hasVariantSmart &&
        variants.itemsStatus === 'ready' &&
        openVariantSmartId === null &&
        periodRecords.length > 0 &&
        !variants.isNewVariantPending;
    // разбор записей дорогой и от правок строк не зависит
    const candidates = useMemo<VariantCandidate[]>(
        () =>
            canMatch
                ? periodRecords.map(record => ({
                      variantSmartId: record.variantSmartId,
                      build: buildOfRecord(record),
                      isFinal: isFinalVariantStage(stageOf(record.variantSmartId)),
                  }))
                : [],
        [canMatch, periodRecords, stageOf],
    );
    const matchedVariantSmartId = useMemo(
        () => (candidates.length ? findMatchingVariant(candidates, { regionCode: context.regionCode, general, alternative }) : null),
        [candidates, context.regionCode, general, alternative],
    );

    const planInput: InvoiceIssuePlanInput = {
        hadBuild: issuePlanHadBuild({
            baselineHadBuild: baseline.hadBuild,
            hasMainRow: Boolean(mainRow),
            isExpressActive,
            hasVariantSmart,
            variantRecordsCount: variants.records.length,
            openVariantSmartId,
        }),
        hasVariantSmart,
        openVariantSmartId,
        matchedVariantSmartId,
        variantRecordsCount: variants.records.length,
        isNewVariantPending: variants.isNewVariantPending,
        isDirty: baseline.isDirty,
        // вариант с подведённым итогом, открытый вручную, не меняется: правки — только новым вариантом
        isOpenVariantFinal: openVariantSmartId !== null && isFinalVariantStage(stageOf(openVariantSmartId)),
    };
    // показанный план — главной кнопки; открытый вариант правили — у формы ещё «новый вариант»
    const plan = decideIssuePlan(planInput);
    const hasVariantChoice = hasDirtyVariantChoice(planInput);
    const targetVariantSmartId = currentTargetVariant(planInput);
    // быстрый счёт в пустой сделке: строки формы и есть сборка сделки, при уходе они остаются
    const { revertOnLeaveRef } = baseline;
    useEffect(() => {
        revertOnLeaveRef.current = revertsOnLeave(plan);
    }, [plan, revertOnLeaveRef]);

    // наполнение по умолчанию ставит только быстрый счёт: форма открыта без сборки, строку собрали в ней
    const shouldMark = shouldMarkDefaultComposition({
        isReady: baseline.isReady,
        hadBuild: baseline.hadBuild,
        hasMainRow: Boolean(mainRow),
        reviewState: context.compositionReviewed,
    });
    useEffect(() => {
        if (shouldMark) dispatch(rowSetActions.setContext({ compositionReviewed: false }));
    }, [dispatch, shouldMark]);

    // журнал счетов: один запрос на открытие формы — для «аннулировать прежний» и поставщика номера сделки
    const invoices = useDealInvoices(domain && dealId !== null ? { domain, dealId } : null);
    useJournalInvoiceOwner({ loaded: invoices });
    // прежние счета сверяются по составу с живыми наборами: та же сверка, что метка журнала
    const resolveCurrentSet = useCurrentSetResolver(hasVariantSmart);
    const isOrderKept = isAlternativeOrderKept(baseline.openedAlternativeIds, alternative);
    const journal = useMemo<VariantInvoicesInput>(
        () => ({
            invoices: invoices.items,
            variantSmartId: targetVariantSmartId,
            freshnessOf: (invoice: DealInvoice) => getInvoiceFreshness(invoice, resolveCurrentSet(invoice)),
            isOrderKept,
        }),
        [invoices.items, targetVariantSmartId, resolveCurrentSet, isOrderKept],
    );
    const selection = useMemo(() => issuedSetsSelection(choice, alternative), [choice, alternative]);
    const cancelCandidates = useMemo(
        () => (isCurrentVariantPlan(plan) ? issueCancelCandidates({ ...journal, selection }) : []),
        [plan, journal, selection],
    );
    // другой состав под прежним номером: «Изменить текущий вариант» уходит с номером от нумератора
    const isCompositionChanged = useMemo(() => isChosenCompositionChanged({ ...journal, selection }), [journal, selection]);
    const options = useIssueOptions({ plan, isCompositionChanged, hasVariantChoice });
    // «Изменить текущий вариант» исправляет ошибку: отметка стоит, пока менеджер её не снял
    const cancelOld = isCancelOldChecked({ mark: cancelMark, choiceKey, plan });
    // неоплаченные счета наборов, которые правка затронула: о них строка у кнопок выбора
    const variantWarning = useMemo(
        () =>
            hasVariantChoice
                ? variantUpdateWarning(
                      touchedUnpaidInvoices({
                          ...journal,
                          base: baseline.build,
                          live: { regionCode: context.regionCode, general, alternative },
                      }),
                  )
                : null,
        [hasVariantChoice, journal, baseline.build, context.regionCode, general, alternative],
    );

    const changeChoice = (update: (current: typeof choice) => typeof choice) => {
        setChoice(update);
        setCancelMark(null);
    };

    const finish = (response: InvoiceGenerateResponse) => {
        baseline.markDone();
        // экран закрыт до ответа: тост со ссылкой на счёт, иначе ссылки потерялись бы
        notifyIssued(response, !mountedRef.current);
        if (needsManualCheck(response)) {
            setResult(response);
            return false;
        }
        if (mountedRef.current) nav.to(ROUTE_KONSTRUCTOR.INVOICES, issuedReturnPoint(ret));
        return true;
    };

    /**
     * Отправка нажатой кнопкой. `dirtyChoice` — выбор менеджера при правленом
     * открытом варианте: главная кнопка — изменить его, второстепенная — новый
     * вариант. Без выбора план тот, что показан.
     */
    const submit = async (dirtyChoice: DirtyVariantChoice = 'update-current') => {
        if (busyRef.current || blocker || !baseline.isReady) return;
        const submitPlan = decideIssuePlan({ ...planInput, dirtyChoice });
        // какая из двух кнопок выбора нажата; кнопка одна — null
        const pressed = hasVariantChoice ? dirtyChoice : null;
        // отказ после ухода с формы менеджер узнает тостом: сделка создана или правки уже в сделке
        const toastsAfterLeave = willCreateDeal || submitPlan === 'update-current';
        let isBuildCommitted = false;
        busyRef.current = true;
        setIsSubmitting(true);
        setError(null);
        baseline.startFlight();
        // номер и отметка — те, что уходят: после commit() план меняется, а поле, отметка и повтор не должны
        const invoiceNumber = options.numberFor(submitPlan, pressed);
        options.pinInvoiceNumber(submitPlan, pressed);
        // срок тоже закрепляется: повтор после обрыва уходит с ним же
        options.setInvoiceDate(options.invoiceDate);
        const cancel = cancelOnSubmit({ plan: submitPlan, mark: cancelMark, choiceKey, candidates: cancelCandidates });
        if (cancel.mark !== cancelMark) setCancelMark(cancel.mark);
        const failAfterLeave = (text: string) => {
            if (toastsAfterLeave || isBuildCommitted) notifyIssueFailedAfterLeave({ error: text, isBuildCommitted });
        };
        let keepBusy = false;
        try {
            const outcome = await dispatch(
                issueInvoice({
                    plan: submitPlan,
                    targetVariantSmartId,
                    choice,
                    format: options.format,
                    withStamps: options.withStamps,
                    invoiceNumber,
                    invoiceDate: options.invoiceDate,
                    cancelInvoiceIds: cancel.cancelInvoiceIds,
                    retry: retryRef.current,
                    makeOperationId: () => crypto.randomUUID(),
                    onBuildCommitted: () => {
                        isBuildCommitted = true;
                        baseline.commit();
                    },
                }),
            );
            if (outcome.ok) {
                retryRef.current = null;
                keepBusy = finish(outcome.response);
                void outcome.isNumberSaved.then(isSaved => {
                    if (!isSaved) notifyNumberNotSaved(outcome.response);
                });
            } else {
                retryRef.current = outcome.retry;
                if (mountedRef.current) setError(outcome.error);
                else failAfterLeave(outcome.error);
            }
        } catch (failure) {
            if (mountedRef.current) setError(invoiceIssueErrorText(failure));
            else failAfterLeave(invoiceIssueErrorText(failure));
        } finally {
            busyRef.current = false;
            baseline.finishFlight(mountedRef.current);
            if (!keepBusy && mountedRef.current) setIsSubmitting(false);
        }
    };

    // пока счёт выставляется, подписи и блоки у кнопок стоят на месте
    const actions = useHeldWhile(
        {
            submitLabel: issueSubmitLabel(plan, willCreateDeal),
            submittingLabel: issueSubmittingLabel(willCreateDeal),
            // правленый открытый вариант: вторая кнопка — сохранить правки новым вариантом
            newVariant: hasVariantChoice
                ? { label: NEW_VARIANT_SUBMIT_LABEL, note: NEW_VARIANT_KEEPS_INVOICES, submit: () => submit('new-variant') }
                : null,
            variantWarning,
            canRevert: canRevertChanges(plan, baseline.hadBuild, baseline.isDirty),
            blocker,
            needsRequisites: isRequisitesBlocker(blocker),
            cancel: {
                isVisible: cancelCandidates.length > 0,
                checked: cancelOld && cancelCandidates.length > 0,
                title:
                    cancelCandidates.length > 1
                        ? 'Аннулировать прежние неоплаченные счета этих наборов'
                        : 'Аннулировать прежний неоплаченный счёт этого набора',
                details: cancelCandidates.map(invoice => `№ ${invoice.number} (${invoiceSetTitle(invoice)})`).join(', '),
                toggle: (next: boolean) => setCancelMark({ key: choiceKey, checked: next }),
            },
        },
        isSubmitting,
    );

    return {
        ...actions,
        isReady: baseline.isReady,
        hadBuild: baseline.hadBuild,
        isExpressBuild: baseline.isExpressBuild,
        isExpressStep: mode === 'express',
        ret,
        plan,
        revert: baseline.revert,
        isSubmitting,
        error: shownError,
        submit: () => submit('update-current'),
        options,
        result: result
            ? { text: manualCheckText(result), links: issuedFileLinks(result), warnings: result.warnings, again: onAgain }
            : null,
        sets: {
            isVisible: hasSetsToChoose(alternative),
            includeGeneral: choice.includeGeneral,
            generalTitle: GENERAL_SET_TITLE,
            setGeneral: (next: boolean) =>
                changeChoice(current => (current.includeGeneral === next ? current : toggleGeneral(current))),
            items: alternative.map((set, index) => ({
                id: set.id,
                title: alternativeSetTitle(index),
                checked: choice.alternativeIds.includes(set.id),
                disabled: !isSelectableSet(set),
            })),
            toggleAlternative: (id: string) => changeChoice(current => toggleAlternative(current, id)),
            isNothingChosen: isNothingChosen(choice, alternative),
        },
        freeLt: freeLtNote(mainRow?.composition, catalog, Boolean(context.serviceDepartment)),
    };
};

export type InvoiceIssue = ReturnType<typeof useInvoiceIssue>;
