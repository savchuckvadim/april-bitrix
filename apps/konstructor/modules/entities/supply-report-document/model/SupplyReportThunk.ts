import { Bitrix } from '@bitrix/index';
import { readFieldValue } from '@workspace/pbx';
import type { AppThunk, RootState } from '@/modules/app/model/store';
import { SUPPLY_REPORT_DEAL_FIELDS, fetchContractForm, initDealDocumentFields } from '../../contract-document';
import { fetchCrmContacts } from '../../crm-contact/model/CrmContactThunk';
import { saveSnapshot } from '../../snapshot';
import { SupplyReportHelper } from '../lib/api/supply-report-helper';
import {
    buildInitSupplyRequest,
    buildSupplyFormRequest,
    buildSupplyReportGenerateRequest,
    supplyReportBlocker,
} from '../lib/build-supply-report-request';
import { fileToBase64 } from '../lib/supply-contacts.util';
import { readStoredSupplyReportFormat, storeSupplyReportFormat } from '../lib/supply-report-format-storage.util';
import { withSelectDefaults } from '../lib/supply-form.util';
import { supplyNumberDefaultPatch, type SupplyNumberSources } from '../lib/supply-number-defaults.util';
import { buildSupplyRpaFilter, pickSupplyRpaId } from '../lib/supply-rpa.util';
import type { InitSupplyFile, SupplyFormItem } from './dto';
import { resolveSupplyManagerName } from './SupplyManagerThunk';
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

export const fetchSupplyForm = (): AppThunk<Promise<void>> => async (dispatch, getState) => {
    const request = buildSupplyFormRequest(getState());
    if (!request) {
        dispatch(supplyReportActions.formFailed('Нет главной строки: соберите комплект'));
        return;
    }
    dispatch(supplyReportActions.formLoading());
    try {
        const response = await helper.form(request);
        dispatch(supplyReportActions.formLoaded(withSelectDefaults(response.supply)));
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

/** Значение поля сделки как строка: строка или число, всё остальное — пусто. */
const dealText = (value: unknown): string =>
    typeof value === 'string' ? value.trim() : typeof value === 'number' ? String(value) : '';

/**
 * Номера, которые уже известны: поля сделки `contract_number` и `invoice_number`
 * (портал заводит их сам, нет поля — пусто) и номер договора с экрана «Договор».
 */
const supplyNumberSourcesOf = (state: RootState): SupplyNumberSources => {
    const portalFields = state.portal.current?.bitrixDeal?.bitrixfields ?? null;
    const deal = state.app.bitrix.deal;
    return {
        dealContractNumber: dealText(readFieldValue(portalFields, deal, 'contract_number')),
        enteredContractNumber: state.contractDocument.contractNumber,
        dealInvoiceNumber: dealText(readFieldValue(portalFields, deal, 'invoice_number')),
    };
};

/**
 * Значение поля формы. Ответ «Да» на «Создавался ли Договор / Счет» открывает
 * группу, и в её пустое поле «Дата и номер» подставляется номер, который уже
 * есть в сделке; менеджер его правит.
 */
export const setSupplyValue =
    (code: string, value: SupplyFormItem['value']): AppThunk<void> =>
    (dispatch, getState) => {
        dispatch(supplyReportActions.setValue({ code, value }));
        const state = getState();
        const patch = supplyNumberDefaultPatch(state.supplyReport.items, code, supplyNumberSourcesOf(state));
        if (patch) dispatch(supplyReportActions.setValue(patch));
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
 * «Сформировать отчёт»: блокер → имя «Менеджера ОП» для строки «Менеджер»
 * (поле компании хранит ID; не прочитался — печатается ID, как раньше) →
 * слепок → generate-document → при включённом процессе init-supply (заявка
 * RPA, файлы, таймлайн по участникам).
 */
export const generateSupplyReport = (): AppThunk<Promise<boolean>> => async (dispatch, getState) => {
    const state = getState();
    const blocker = supplyReportBlocker(state);
    if (blocker) {
        dispatch(supplyReportActions.generateFailed(blocker));
        return false;
    }
    const managerName = await dispatch(resolveSupplyManagerName());
    // Незаполненное не блокирует (как у договора): пустые места отчёта бэк
    // заполняет прочерками, список недостающего виден под кнопкой. Ни реквизит
    // клиента, ни ранее созданный договор не нужны; null здесь — только если
    // главную строку не разобрать по каталогу.
    const request = buildSupplyReportGenerateRequest(getState(), managerName);
    if (!request) {
        dispatch(supplyReportActions.generateFailed(SUPPLY_REPORT_NO_CONTENT));
        return false;
    }
    dispatch(supplyReportActions.generateStarted());
    // поставщик, на которого печатается отчёт
    const providerId = state.documentProvider.current?.id ?? null;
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
        // поставщика сменили, пока отчёт формировался: готовый результат — прежнего поставщика
        if ((getState().documentProvider.current?.id ?? null) !== providerId) {
            dispatch(supplyReportActions.generateStale());
        }
        return true;
    } catch (error) {
        dispatch(supplyReportActions.generateFailed(errorText(error, 'отчёт не сформирован')));
        return false;
    }
};
