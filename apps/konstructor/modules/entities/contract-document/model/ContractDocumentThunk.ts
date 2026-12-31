import { findPortalField } from '@workspace/pbx';
import type { AppThunk, RootState } from '@/modules/app/model/store';
import { requestErrorText, SERVER_ERROR_TEXT } from '@/modules/shared/lib/request-error.util';
import { settleWithin } from '@/modules/shared/lib/settle-within.util';
import { toInputDate } from '../../offer-document';
// прямыми путями: баррель сервисного периода тянет слепок и поставщика
import { writePeriodField } from '../../service-offer/model/PeriodFieldThunk';
import { selectOpenPeriod, selectPeriodFieldValue, selectPeriodFields } from '../../service-offer/model/period-fields.selectors';
import { selectIsCurrentPeriod, selectIsNextPeriodUnsaved } from '../../service-offer/model/period.selectors';
import { saveSnapshot } from '../../snapshot';
import { ContractDocumentHelper } from '../lib/api/contract-document-helper';
import { buildCommonContractRequest } from '../lib/build-common-contract-request';
import {
    buildContractGenerateRequest,
    buildSpecificationFormRequest,
    buildUnitContractGenerateRequest,
    buildUnitSpecificationFormRequest,
} from '../lib/build-contract-request';
import { toBitrixDate } from '../lib/contract-validation';
import { commonContractBlocker, singleContractBlocker, unitContractBlocker } from '../lib/select-contract-blocker';
import { selectContractUnits } from '../lib/select-contract-units';
import { contractDocumentActions } from './ContractDocumentSlice';
import type { ContractSpecificationFormRequest } from './dto';
import { runContractRequest } from './run-contract-request';
import {
    ALL_DEAL_DOCUMENT_FIELDS,
    CONTRACT_DEAL_FIELDS,
    type ContractDealField,
    type ContractDealFieldValues,
    type ContractUnitState,
} from './types';

const helper = new ContractDocumentHelper();

/**
 * Сколько ждать форму договора. Обычно бэк отвечает за секунду; предел нужен
 * кнопке: она ждёт спецификацию и за зависшим запросом не открылась бы никогда.
 */
const FORM_TIMEOUT_MS = 30_000;

/** Ответ на запрос формы: сама форма или текст, почему её нет. */
type FormReply = { form: Pick<ContractUnitState, 'contractForm' | 'specification'> } | { error: string };

const requestForm = async (request: ContractSpecificationFormRequest): Promise<FormReply> => {
    try {
        const settled = await settleWithin(helper.specificationForm(request), FORM_TIMEOUT_MS);
        if (settled.timedOut) return { error: SERVER_ERROR_TEXT };
        const { contract, specification } = settled.value;
        return { form: { contractForm: contract, specification } };
    } catch (error) {
        return { error: requestErrorText(error, 'форма договора не загружена') };
    }
};

/**
 * Вход на экран договора: поля сделки из Bitrix по pbx-кодам (один раз на
 * сделку — менеджер мог уже править), затем форма с бэка. Форма зависит от
 * сборки, поэтому запрашивается на каждом входе и ещё раз, когда сборка
 * сменилась на открытом экране (новая `formRevision`).
 * Когда варианты продаются вместе, у каждой договорной единицы своя форма:
 * состояние ушедших из сделки единиц удаляется, формы остальных запрашиваются
 * по одной, друг за другом (после живой формы, её читает отчёт о поставке).
 */
export const initContractDocument = (): AppThunk<Promise<void>> => async (dispatch, getState) => {
    dispatch(initDealDocumentFields(CONTRACT_DEAL_FIELDS));
    const { units } = selectContractUnits(getState());
    dispatch(contractDocumentActions.unitsRetained(units.map(unit => unit.key)));
    const { formRevision } = getState().contractDocument;
    await dispatch(fetchContractForm());
    for (const unit of units) {
        // сборка сменилась на ходу: экран уже начал новый вход, этот заканчивается
        if (getState().contractDocument.formRevision !== formRevision) return;
        await dispatch(fetchContractUnitForm(unit.key));
    }
};

/**
 * Дефолты полей открытого периода (сделка или смарт следующего периода) из
 * Bitrix по pbx-кодам — только для кодов, которых в состоянии ещё нет: экраны
 * договора и отчёта делят одно хранилище, и правка менеджера на одном экране не
 * должна перетираться входом на другой. Поля на портале нет или его установили
 * позже и оно пустое — значение из слепка.
 */
export const initDealDocumentFields =
    (fields: ContractDealField[]): AppThunk<void> =>
    (dispatch, getState) => {
        const state = getState();
        const portalFields = selectPeriodFields(state);
        const { dealFields: current, keptFields } = state.contractDocument;
        const values: ContractDealFieldValues = { ...current };
        for (const field of fields) {
            if (field.code in current) continue;
            if (!findPortalField(portalFields, field.code)) {
                values[field.code] = keptFields[field.code] ?? '';
                continue;
            }
            const raw = selectPeriodFieldValue(state, field.code);
            const stored = field.type === 'date' ? toInputDate(raw) : typeof raw === 'string' ? raw.trim() : '';
            values[field.code] = stored || (keptFields[field.code] ?? '');
        }
        dispatch(contractDocumentActions.setDealFieldsDefaults(values));
    };

/**
 * Форма договора по живой сборке. Сборка сменилась, пока форма читалась: ответ
 * относится к прежней и отбрасывается. Открытый экран договора или отчёта о
 * поставке к этому времени перечитывает форму сам; если читать её некому (экран
 * уже закрыт), запрос повторяется здесь.
 */
export const fetchContractForm = (): AppThunk<Promise<void>> => async (dispatch, getState) => {
    const request = buildSpecificationFormRequest(getState());
    if (!request) {
        dispatch(contractDocumentActions.formFailed('Нет главной строки: соберите комплект'));
        return;
    }
    const { formRevision } = getState().contractDocument;
    dispatch(contractDocumentActions.formLoading());
    const reply = await requestForm(request);
    const current = getState().contractDocument;
    if (current.formRevision !== formRevision) {
        if (current.formStatus === 'idle') await dispatch(fetchContractForm());
        return;
    }
    dispatch(
        'form' in reply
            ? contractDocumentActions.formLoaded(reply.form)
            : contractDocumentActions.formFailed(reply.error),
    );
};

/**
 * Значение, которому нет места на портале → слепок; то же самое уже лежит —
 * запроса нет (`isRetry`: прошлая запись не удалась, лежит ли оно там, неизвестно).
 * Слепок действующего комплекта отдела сервиса поле само не переписывает, а у
 * следующего периода без элемента смарта его ещё нет: значение уйдёт с
 * документом или первым сохранением.
 */
const keepField =
    (code: string, value: string, isRetry = false): AppThunk<Promise<string | null>> =>
    async (dispatch, getState) => {
        if (!isRetry && (getState().contractDocument.keptFields[code] ?? '') === value) return null;
        dispatch(contractDocumentActions.fieldKept({ code, value }));
        if (selectIsCurrentPeriod(getState()) || selectIsNextPeriodUnsaved(getState())) return null;
        if (await dispatch(saveSnapshot({ variantsWrittenByCaller: true }))) return null;
        return getState().snapshot.saveError ?? 'сборка не записана';
    };

/**
 * Поле по blur → Bitrix: в сделку, а в следующем периоде отдела сервиса — в
 * элемент смарта (легаси updateDeal / updateServiceOfferSmart). Поля на портале
 * нет — в слепок. Поле установили позже, а значение ещё в слепке — после записи
 * в поле из слепка оно уходит, иначе вернулось бы в очищенное поле. Значение в
 * состоянии уже новое; ошибка записи показывается, но поле не откатываем —
 * менеджер повторит blur.
 */
export const saveContractDealField =
    (code: string): AppThunk<Promise<void>> =>
    async (dispatch, getState) => {
        const state = getState();
        const field = ALL_DEAL_DOCUMENT_FIELDS.find(item => item.code === code);
        const dealId = state.app.dealId;
        if (!field || !dealId) return;
        const raw = state.contractDocument.dealFields[code] ?? '';
        const value = field.type === 'date' ? toBitrixDate(raw) : raw.trim();
        const period = selectOpenPeriod(state);
        const isRetry = state.contractDocument.saveError !== null;
        dispatch(contractDocumentActions.savingField(code));
        const written = await dispatch(writePeriodField({ dealId, code, value, period }));
        // пока поле писалось, открыли другой период: его экран об этой записи не знает
        if (selectOpenPeriod(getState()) !== period) return;
        const error =
            written.kind === 'failed'
                ? written.error
                : await dispatch(written.kind === 'no-field' ? keepField(code, raw.trim(), isRetry) : keepField(code, ''));
        dispatch(
            error
                ? contractDocumentActions.saveFailed(`Поле «${field.label}» не записано: ${error}`)
                : contractDocumentActions.savingField(null),
        );
    };

/**
 * «Сформировать договор»: слепок сделки → contract/generate (DOCX +
 * комментарий в таймлайн). Незаполненные поля и реквизиты не останавливают:
 * на их месте бэк ставит прочерки (решение владельца 05.11.2026).
 * Спецификация ещё загружается — договора нет, как и у кнопки.
 * Ссылка — в состоянии; во фрейме экран уводит в сделку.
 */
export const generateContract = (): AppThunk<Promise<boolean>> =>
    runContractRequest({ blockerOf: singleContractBlocker, buildRequest: buildContractGenerateRequest });

/**
 * Один договор на все варианты комплекта: у каждого варианта своя
 * спецификация, номер, даты, реквизиты и поставщик общие. Результат — там же,
 * где у договора по открытой сборке.
 */
export const generateCommonContract = (): AppThunk<Promise<boolean>> =>
    runContractRequest({ blockerOf: commonContractBlocker, buildRequest: buildCommonContractRequest });

/** Единица договора по ключу среди текущих участников; вышла из сделки — undefined. */
const findUnit = (state: RootState, key: string) =>
    selectContractUnits(state).units.find(candidate => candidate.key === key);

/**
 * Форма договора одной единицы: общая часть и спецификация по набору её
 * варианта. Сборка сменилась, пока форма читалась, — ответ отбрасывается: формы
 * единиц живут только на экране договора, и он уже перечитывает их.
 */
export const fetchContractUnitForm =
    (key: string): AppThunk<Promise<void>> =>
    async (dispatch, getState) => {
        const state = getState();
        const unit = findUnit(state, key);
        if (!unit) return;
        const request = buildUnitSpecificationFormRequest(state, unit);
        if (!request) {
            dispatch(
                contractDocumentActions.unitFormFailed({ key, error: 'Нет главной строки варианта: соберите комплект' }),
            );
            return;
        }
        const { formRevision } = state.contractDocument;
        dispatch(contractDocumentActions.unitFormLoading({ key }));
        const reply = await requestForm(request);
        if (getState().contractDocument.formRevision !== formRevision) return;
        dispatch(
            'form' in reply
                ? contractDocumentActions.unitFormLoaded({ key, ...reply.form })
                : contractDocumentActions.unitFormFailed({ key, error: reply.error }),
        );
    };

/**
 * «Сформировать» у договорной единицы: слепок сделки → contract/generate по
 * набору строк её варианта. Номер и спецификация — свои у единицы, поля
 * сделки, реквизит и поставщик общие. Спецификация ещё не загружена — договора
 * нет. Результат и ошибка пишутся в состояние единицы; возвращает, удалось ли
 * формирование.
 */
export const generateContractUnit =
    (key: string): AppThunk<Promise<boolean>> =>
    async (dispatch, getState) => {
        const state = getState();
        const unit = findUnit(state, key);
        if (!unit) {
            dispatch(
                contractDocumentActions.unitGenerateFailed({ key, error: 'Вариант больше не участвует в документах' }),
            );
            return false;
        }
        const blocker = unitContractBlocker(state, unit);
        if (blocker) {
            dispatch(contractDocumentActions.unitGenerateFailed({ key, error: blocker }));
            return false;
        }
        const values = state.contractDocument.units[key];
        const request = buildUnitContractGenerateRequest(state, unit, {
            specification: values?.specification ?? [],
            contractNumber: values?.contractNumber ?? '',
        });
        if (!request) {
            dispatch(
                contractDocumentActions.unitGenerateFailed({
                    key,
                    error: 'Нет договора или поставки главной строки варианта',
                }),
            );
            return false;
        }
        dispatch(contractDocumentActions.unitGenerateStarted({ key }));
        const providerId = state.documentProvider.current?.id ?? null;
        try {
            await dispatch(saveSnapshot());
            const response = await helper.generate(request);
            dispatch(
                contractDocumentActions.unitGenerateDone({
                    key,
                    link: response.link,
                    documentName: response.documentName,
                    savedToDisk: response.savedToDisk,
                }),
            );
            // поставщика сменили, пока договор формировался: результат прежнего поставщика устарел
            if ((getState().documentProvider.current?.id ?? null) !== providerId) {
                dispatch(contractDocumentActions.generateStale());
            }
            return true;
        } catch (error) {
            dispatch(
                contractDocumentActions.unitGenerateFailed({
                    key,
                    error: requestErrorText(error, 'договор не сформирован'),
                }),
            );
            return false;
        }
    };

/**
 * «Сформировать все договоры»: единицы по очереди, каждая со своим слепком и
 * своим результатом. Сбой одной единицы не останавливает остальные, его
 * ошибка лежит в состоянии этой единицы. Возвращает true, только если
 * удались все; единиц нет — false (сформировано ничего).
 */
export const generateContractUnits = (): AppThunk<Promise<boolean>> => async (dispatch, getState) => {
    const keys = selectContractUnits(getState()).units.map(unit => unit.key);
    if (!keys.length) return false;
    let allDone = true;
    for (const key of keys) {
        const done = await dispatch(generateContractUnit(key));
        if (!done) allDone = false;
    }
    return allDone;
};
