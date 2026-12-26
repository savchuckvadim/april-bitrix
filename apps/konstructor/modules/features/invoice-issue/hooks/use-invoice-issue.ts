'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useAppDispatch, useAppSelector } from '@/modules/app';
import { selectCatalog } from '@/modules/entities/catalog';
import {
    buildOfRecord,
    isFinalVariantStage,
    selectVariantStageOf,
} from '@/modules/entities/complect-variant';
import {
    cancelableInvoices,
    useDealInvoices,
    type InvoiceGenerateResponse,
} from '@/modules/entities/deal-invoice';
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
    isCancelOldChecked,
    variantIssuedInvoices,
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
    selectWillCreateDealForInvoice,
} from '../model/invoice-issue.selectors';
import { issueInvoice } from '../model/issue-invoice.thunk';
import { useIssueBaseline } from './use-issue-baseline';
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
    const stageOf = useAppSelector(selectVariantStageOf);
    const hasVariantSmart = useAppSelector(selectHasVariantSmart);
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
        variants.openVariantSmartId === null &&
        variants.records.length > 0 &&
        !variants.isNewVariantPending;
    // разбор записей дорогой и от правок строк не зависит
    const candidates = useMemo<VariantCandidate[]>(
        () =>
            canMatch
                ? variants.records.map(record => ({
                      variantSmartId: record.variantSmartId,
                      build: buildOfRecord(record),
                      isFinal: isFinalVariantStage(stageOf(record.variantSmartId)),
                  }))
                : [],
        [canMatch, variants.records, stageOf],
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
            openVariantSmartId: variants.openVariantSmartId,
        }),
        hasVariantSmart,
        openVariantSmartId: variants.openVariantSmartId,
        matchedVariantSmartId,
        variantRecordsCount: variants.records.length,
        isNewVariantPending: variants.isNewVariantPending,
        isDirty: baseline.isDirty,
    };
    // показанный план — главной кнопки; открытый вариант правили — у формы ещё «новый вариант»
    const plan = decideIssuePlan(planInput);
    const hasVariantChoice = hasDirtyVariantChoice(planInput);
    const targetVariantSmartId = currentTargetVariant(planInput);
    const options = useIssueOptions(plan);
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
    const cancelCandidates = useMemo(
        () =>
            isCurrentVariantPlan(plan)
                ? cancelableInvoices(invoices.items, targetVariantSmartId, issuedSetsSelection(choice, alternative))
                : [],
        [plan, invoices.items, targetVariantSmartId, choice, alternative],
    );
    // «Изменить текущий вариант» исправляет ошибку: отметка стоит, пока менеджер её не снял
    const cancelOld = isCancelOldChecked({ mark: cancelMark, choiceKey, plan });
    // счета варианта по прежней сборке: о них строка у кнопок выбора
    const variantWarning = useMemo(
        () =>
            hasVariantChoice
                ? variantUpdateWarning(variantIssuedInvoices(invoices.items, variants.openVariantSmartId))
                : null,
        [hasVariantChoice, invoices.items, variants.openVariantSmartId],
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
        // «Создать сделку и выставить счёт»: отказ после ухода с формы менеджер узнает тостом
        const createsDeal = willCreateDeal;
        busyRef.current = true;
        setIsSubmitting(true);
        setError(null);
        baseline.startFlight();
        // номер на экране — тот, что уходит: после commit() план меняется, а поле не должно
        const invoiceNumber = options.numberFor(submitPlan);
        options.pinInvoiceNumber(submitPlan);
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
                    // прежние счета аннулируются только у счёта к тому же варианту; новый вариант их не трогает
                    cancelInvoiceIds:
                        cancelOld && isCurrentVariantPlan(submitPlan) ? cancelCandidates.map(invoice => invoice.id) : [],
                    retry: retryRef.current,
                    makeOperationId: () => crypto.randomUUID(),
                    onBuildCommitted: baseline.commit,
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
                else if (createsDeal) notifyIssueFailedAfterLeave(outcome.error);
            }
        } catch (failure) {
            if (mountedRef.current) setError(invoiceIssueErrorText(failure));
            else if (createsDeal) notifyIssueFailedAfterLeave(invoiceIssueErrorText(failure));
        } finally {
            busyRef.current = false;
            baseline.finishFlight(mountedRef.current);
            if (!keepBusy && mountedRef.current) setIsSubmitting(false);
        }
    };

    return {
        isReady: baseline.isReady,
        hadBuild: baseline.hadBuild,
        isExpressBuild: baseline.isExpressBuild,
        isExpressStep: mode === 'express',
        ret,
        plan,
        submitLabel: issueSubmitLabel(plan, willCreateDeal),
        // правленый открытый вариант: вторая кнопка — сохранить правки новым вариантом
        newVariant: hasVariantChoice
            ? { label: NEW_VARIANT_SUBMIT_LABEL, submit: () => submit('new-variant') }
            : null,
        variantWarning,
        submittingLabel: issueSubmittingLabel(willCreateDeal),
        canRevert: canRevertChanges(plan, baseline.hadBuild, baseline.isDirty) && !isSubmitting,
        revert: baseline.revert,
        blocker,
        needsRequisites: isRequisitesBlocker(blocker),
        isSubmitting,
        error,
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
        freeLt: freeLtNote(mainRow?.composition, catalog, Boolean(context.serviceDepartment)),
    };
};

export type InvoiceIssue = ReturnType<typeof useInvoiceIssue>;
