import { Bitrix } from '@bitrix/index';
import { readFieldValue } from '@workspace/pbx';
import type { AppThunk, RootState } from '@/modules/app/model/store';
import { SUPPLY_REPORT_DEAL_FIELDS, fetchContractForm, initDealDocumentFields } from '../../contract-document';
import { fetchCrmContacts } from '../../crm-contact/model/CrmContactThunk';
import { updateDealField } from '../../deal';
import { saveSnapshot } from '../../snapshot';
import { SupplyReportHelper } from '../lib/api/supply-report-helper';
import {
    buildInitSupplyRequest,
    buildSupplyFormRequest,
    buildSupplyReportGenerateRequest,
    supplyFormScope,
    supplyReportBlocker,
} from '../lib/build-supply-report-request';
import { fileToBase64 } from '../lib/supply-contacts.util';
import { supplyDealWrite } from '../lib/supply-deal-value.util';
import { buildSupplyDraft, normalizeSupplyDraft } from '../lib/supply-draft.util';
import { readStoredSupplyReportFormat, storeSupplyReportFormat } from '../lib/supply-report-format-storage.util';
import { visibleSupplyItems, withSelectDefaults } from '../lib/supply-form.util';
import {
    supplyNumberDefaultPatch,
    withSupplyNumberDefaults,
    type SupplyNumberSources,
} from '../lib/supply-number-defaults.util';
import { buildSupplyRpaFilter, pickSupplyRpaId } from '../lib/supply-rpa.util';
import { withDraftSupplyValues, withStoredSupplyValues } from '../lib/supply-stored-values.util';
import type { InitSupplyFile, SupplyFormItem } from './dto';
import { supplyReportActions } from './SupplyReportSlice';
import type { SupplyReportFormat } from './types';

const helper = new SupplyReportHelper();

const errorText = (error: unknown, fallback: string): string =>
    error instanceof Error ? error.message : fallback;

/**
 * Главную строку не разобрать по каталогу. «Договор» здесь — вид договора
 * строки (Интернет, Абонемент…), а не созданный ранее документ договора.
 */
const SUPPLY_REPORT_NO_CONTENT =
    'Главная строка не собрана: проверьте её состав, вид договора и поставку.';

/** Значение поля сделки как строка: строка или число, всё остальное — пусто. */
const dealText = (value: unknown): string =>
    typeof value === 'string' ? value.trim() : typeof value === 'number' ? String(value) : '';

/** Поля сделки портала по pbx-кодам; портал не загружен — null. */
const dealFieldsOf = (state: RootState) => state.portal.current?.bitrixDeal?.bitrixfields ?? null;

/**
 * Номера, которые уже известны: поля сделки `contract_number` и `invoice_number`
 * (портал заводит их сам, нет поля — пусто) и номер договора с экрана «Договор».
 */
const supplyNumberSourcesOf = (state: RootState): SupplyNumberSources => {
    const portalFields = dealFieldsOf(state);
    const deal = state.app.bitrix.deal;
    return {
        dealContractNumber: dealText(readFieldValue(portalFields, deal, 'contract_number')),
        enteredContractNumber: state.contractDocument.contractNumber,
        dealInvoiceNumber: dealText(readFieldValue(portalFields, deal, 'invoice_number')),
    };
};

/**
 * Вход на экран отчёта: поля сделки по pbx-кодам, спецификация (её читает
 * отчёт), форма отчёта с бэка, контакты сделки и компании (слайс crm-contact) и
 * открытая заявка RPA.
 * Форма запрашивается один раз на сделку — менеджер её заполняет.
 */
export const initSupplyReport = (): AppThunk<Promise<void>> => async (dispatch, getState) => {
    dispatch(initDealDocumentFields(SUPPLY_REPORT_DEAL_FIELDS));
    const state = getState();
    const tasks: Promise<unknown>[] = [];
    if (state.contractDocument.formStatus === 'idle' || state.contractDocument.formStatus === 'error') {
        tasks.push(dispatch(fetchContractForm()));
    }
    if (state.supplyReport.formStatus === 'idle' || state.supplyReport.formStatus === 'error') {
        tasks.push(dispatch(fetchSupplyForm()));
    }
    // уже загруженное для этой сделки и компании не перечитывается
    tasks.push(dispatch(fetchCrmContacts()));
    if (state.supplyReport.rpaId === null) tasks.push(dispatch(findSupplyRpa()));
    await Promise.all(tasks);
};

/**
 * Форма с бэка и то, что менеджер сохранил раньше: поля сделки — из сделки
 * в сторе, остальное — из черновика слепка. Умолчания формы и экрана
 * (первый вариант списка, номер договора и счёта) заполняют только пустое.
 */
export const fetchSupplyForm = (): AppThunk<Promise<void>> => async (dispatch, getState) => {
    const request = buildSupplyFormRequest(getState());
    if (!request) {
        dispatch(supplyReportActions.formFailed('Нет главной строки: соберите комплект'));
        return;
    }
    dispatch(supplyReportActions.formLoading());
    try {
        const response = await helper.form(request);
        const state = getState();
        const stored = withStoredSupplyValues(withSelectDefaults(response.supply), {
            fields: dealFieldsOf(state),
            deal: state.app.bitrix.deal,
            draft: state.supplyReport.draft,
        });
        dispatch(supplyReportActions.formLoaded(withSupplyNumberDefaults(stored, supplyNumberSourcesOf(state))));
    } catch (error) {
        dispatch(supplyReportActions.formFailed(errorText(error, 'форма отчёта не загружена')));
    }
};

/**
 * Открытая заявка RPA «Поставка» этой сделки (легаси getRpaHelper): её
 * init-supply обновит, иначе создаст. Процесса на портале нет — пропускаем.
 */
export const findSupplyRpa = (): AppThunk<Promise<void>> => async (dispatch, getState) => {
    const state = getState();
    const portal = state.portal.current;
    const dealId = state.app.dealId;
    if (!portal || !dealId) return;
    try {
        const bitrix = Bitrix.getService();
        const typeId = buildSupplyRpaFilter(portal, dealId, [])?.typeId;
        if (!typeId) return;
        const stages = await bitrix.rpaStage.listForType(typeId);
        const query = buildSupplyRpaFilter(portal, dealId, stages);
        if (!query) return;
        const response = (await bitrix.rpaItem.list({ typeId: query.typeId, filter: query.filter })) as
            | { items?: Array<{ id?: number | string }> }
            | null;
        dispatch(supplyReportActions.setRpaId(pickSupplyRpaId(response?.items ?? [])));
    } catch (error) {
        console.warn('supply-report: заявка RPA не найдена', error);
    }
};

/**
 * Черновик по открытой форме: видимые поля, которым нет места в сделке.
 * Форма не открыта — черновик остаётся тем, что пришёл из слепка.
 */
const refreshSupplyDraft = (): AppThunk<void> => (dispatch, getState) => {
    const state = getState();
    if (state.supplyReport.formStatus !== 'ready') return;
    const scope = supplyFormScope(state);
    if (!scope) return;
    const visible = visibleSupplyItems(state.supplyReport.items, scope);
    dispatch(supplyReportActions.setDraft(buildSupplyDraft(visible, dealFieldsOf(state))));
};

/**
 * Значение поля формы. Ответ «Да» на «Создавался ли Договор / Счет» открывает
 * группу, и в её пустое поле «Дата и номер» подставляется номер, который уже
 * есть в сделке; менеджер его правит. Возвращает код поля, которое заполнила
 * подстановка, или null.
 */
export const setSupplyValue =
    (code: string, value: SupplyFormItem['value']): AppThunk<string | null> =>
    (dispatch, getState) => {
        dispatch(supplyReportActions.setValue({ code, value }));
        const state = getState();
        const patch = supplyNumberDefaultPatch(state.supplyReport.items, code, supplyNumberSourcesOf(state));
        if (patch) dispatch(supplyReportActions.setValue(patch));
        dispatch(refreshSupplyDraft());
        return patch?.code ?? null;
    };

/**
 * Поле формы → сделка, когда менеджер ушёл с поля (вариант списка — сразу
 * при выборе), тем же путём, что блок «Сделка и поставка». Поле живёт не в
 * сделке или там уже то же значение — запроса нет. Ошибка записи видна в
 * блоке, значение на экране остаётся: менеджер повторит.
 */
export const saveSupplyField =
    (code: string): AppThunk<Promise<void>> =>
    async (dispatch, getState) => {
        const state = getState();
        const dealId = state.app.dealId;
        const item = state.supplyReport.items.find(entry => entry.code === code);
        if (!dealId || !item) return;
        const write = supplyDealWrite(item, dealFieldsOf(state), state.app.bitrix.deal);
        if (!write) return;
        dispatch(supplyReportActions.fieldSaving(code));
        const result = await dispatch(updateDealField({ dealId, value: write.value, fieldCode: code }));
        if (updateDealField.rejected.match(result)) {
            dispatch(
                supplyReportActions.fieldSaveFailed(
                    typeof result.payload === 'string' ? result.payload : `Поле «${item.name}» не записано в сделку`,
                ),
            );
            return;
        }
        dispatch(supplyReportActions.fieldSaved());
    };

/**
 * Выбор варианта списка: в форму и сразу в сделку. Номер, который
 * подстановка поставила в открывшуюся группу, пишется следом: менеджер видит
 * его в поле как введённый.
 */
export const pickSupplyOption =
    (code: string, value: SupplyFormItem['value']): AppThunk<Promise<void>> =>
    async dispatch => {
        const patched = dispatch(setSupplyValue(code, value));
        await dispatch(saveSupplyField(code));
        if (patched) await dispatch(saveSupplyField(patched));
    };

/**
 * Черновик из слепка сделки. Форма уже открыта — его значения ложатся поверх
 * полей черновика; поля сделки не трогаются.
 */
export const restoreSupplyDraft =
    (raw: unknown): AppThunk<void> =>
    (dispatch, getState) => {
        const draft = normalizeSupplyDraft(raw);
        dispatch(supplyReportActions.setDraft(draft));
        const state = getState();
        if (state.supplyReport.formStatus !== 'ready') return;
        dispatch(
            supplyReportActions.formLoaded(withDraftSupplyValues(state.supplyReport.items, dealFieldsOf(state), draft)),
        );
    };

/** Файл формы (договор / счёт) → base64 в состояние; null — снять файл. */
export const pickSupplyFile =
    (code: string, file: File | null): AppThunk<Promise<void>> =>
    async dispatch => {
        if (!file) {
            dispatch(supplyReportActions.setFile({ code, file: null }));
            return;
        }
        const base64 = await fileToBase64(file);
        dispatch(supplyReportActions.setFile({ code, file: { filename: file.name, base64 } }));
    };

/**
 * Формат, который менеджер выбирал раньше: читается из браузера при открытии
 * экрана. Ничего не сохранено — остаётся текущий (по умолчанию Word).
 */
export const restoreSupplyReportFormat = (): AppThunk<void> => dispatch => {
    const stored = readStoredSupplyReportFormat();
    if (stored) dispatch(supplyReportActions.setFormat(stored));
};

/** Выбор формата на экране: в состояние и в браузер, чтобы помнился между сессиями. */
export const chooseSupplyReportFormat =
    (format: SupplyReportFormat): AppThunk<void> =>
    dispatch => {
        dispatch(supplyReportActions.setFormat(format));
        storeSupplyReportFormat(format);
    };

/**
 * «Сформировать отчёт»: блокер → слепок → generate-document → при включённом
 * процессе init-supply (заявка RPA, файлы, таймлайн по участникам).
 */
export const generateSupplyReport = (): AppThunk<Promise<boolean>> => async (dispatch, getState) => {
    const state = getState();
    const blocker = supplyReportBlocker(state);
    if (blocker) {
        dispatch(supplyReportActions.generateFailed(blocker));
        return false;
    }
    // Незаполненное не блокирует (как у договора): пустые места отчёта бэк
    // заполняет прочерками, список недостающего виден под кнопкой. Ни реквизит
    // клиента, ни ранее созданный договор не нужны; null здесь — только если
    // главную строку не разобрать по каталогу.
    const request = buildSupplyReportGenerateRequest(state);
    if (!request) {
        dispatch(supplyReportActions.generateFailed(SUPPLY_REPORT_NO_CONTENT));
        return false;
    }
    dispatch(supplyReportActions.generateStarted());
    try {
        await dispatch(saveSnapshot());
        const { result } = await helper.generate(request);
        let rpaId: number | null = null;
        if (state.supplyReport.needProcess) {
            const files: InitSupplyFile[] = Object.entries(state.supplyReport.files).map(([code, file]) => ({
                code,
                filename: file.filename,
                base64: file.base64,
            }));
            const initRequest = buildInitSupplyRequest(getState(), result.file, files);
            // раньше шаг молча пропускался: галка стоит, заявки нет, менеджер не знает
            if (!initRequest) {
                throw new Error(`Отчёт сформирован, но процесс поставки не запущен. ${SUPPLY_REPORT_NO_CONTENT}`);
            }
            const response = await helper.initSupply(initRequest);
            rpaId = response.id_rpa;
        }
        dispatch(supplyReportActions.generateDone({ link: result.link, rpaId }));
        return true;
    } catch (error) {
        dispatch(supplyReportActions.generateFailed(errorText(error, 'отчёт не сформирован')));
        return false;
    }
};
