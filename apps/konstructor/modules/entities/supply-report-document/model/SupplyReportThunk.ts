import { Bitrix } from '@bitrix/index';
import type { AppThunk, RootState } from '@/modules/app/model/store';
// прямым путём: баррель карточки клиента тянет хуки
import { settleCompanyChoices } from '../../client-card/model/ClientCardThunk';
import { SUPPLY_REPORT_DEAL_FIELDS, fetchContractForm, initDealDocumentFields } from '../../contract-document';
import { fetchCrmContacts } from '../../crm-contact/model/CrmContactThunk';
import { selectIsServiceSmartMode, selectServiceSmartId } from '../../service-offer/model/ServiceOfferSlice';
import { selectOpenPeriod } from '../../service-offer/model/period-fields.selectors';
import { saveSnapshot } from '../../snapshot';
import { SupplyReportHelper } from '../lib/api/supply-report-helper';
import {
    buildInitSupplyRequest,
    buildSupplyFormRequest,
    buildSupplyReportGenerateRequest,
    supplyFilesOf,
} from '../lib/build-supply-report-request';
import { supplyReportBlocker } from '../lib/supply-report-checks';
import { newVariantBlocker } from '../lib/supply-variants-note';
import { readStoredSupplyReportFormat, storeSupplyReportFormat } from '../lib/supply-report-format-storage.util';
import { withSelectDefaults } from '../lib/supply-form.util';
import { printedInvoiceNumberOf, withSupplyNumberDefaults } from '../lib/supply-number-defaults.util';
import { buildSupplyRpaFilter, pickSupplyRpaId } from '../lib/supply-rpa.util';
import { supplyNumberSourcesOf, supplyStoredSourceOf } from '../lib/supply-sources.util';
import { withStoredSupplyValues } from '../lib/supply-stored-values.util';
import { selectIsLightHandover } from './light-handover.selectors';
import { refreshSupplyFileLinks, settleSupplyFiles } from './SupplyFileThunk';
import { resolveSupplyManagerName } from './SupplyManagerThunk';
import { supplyReportActions } from './SupplyReportSlice';
import type { SupplyGenerateResult, SupplyReportFormat } from './types';

const helper = new SupplyReportHelper();

const errorText = (error: unknown, fallback: string): string =>
    error instanceof Error ? error.message : fallback;

/**
 * Главную строку не разобрать по каталогу. «Договор» здесь — вид договора
 * строки (Интернет, Абонемент…), а не созданный ранее документ договора.
 */
export const SUPPLY_REPORT_NO_CONTENT =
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
        const defaults = withSelectDefaults(response.supply);
        const stored = withStoredSupplyValues(defaults, supplyStoredSourceOf(state));
        dispatch(
            supplyReportActions.formOpened({
                items: withSupplyNumberDefaults(stored, supplyNumberSourcesOf(state)),
                defaults,
            }),
        );
    } catch (error) {
        dispatch(supplyReportActions.formFailed(errorText(error, 'форма отчёта не загружена')));
    }
};

/**
 * Открытая заявка RPA «Поставка» этой сделки (легаси getRpaHelper): её
 * init-supply обновит, иначе создаст. Процесса на портале нет — пропускаем.
 * У следующего периода отдела сервиса заявка своя: пока его элемент смарта не
 * создан, искать нечего. Отказ Битрикса отправку не держит: перед записью
 * открытую заявку ищет и проверяет сам init-supply.
 */
export const findSupplyRpa = (): AppThunk<Promise<void>> => async (dispatch, getState) => {
    const state = getState();
    const portal = state.portal.current;
    const dealId = state.app.dealId;
    const serviceSmartId = selectServiceSmartId(state);
    if (!portal || !dealId || (selectIsServiceSmartMode(state) && !serviceSmartId)) return;
    const period = selectOpenPeriod(state);
    // ответ опоздал: открыли другой период (у него своя заявка) или её номер уже
    // известен — нашли раньше либо создали отчётом
    const isLate = () => selectOpenPeriod(getState()) !== period || getState().supplyReport.rpaId !== null;
    try {
        const bitrix = Bitrix.getService();
        const typeId = buildSupplyRpaFilter(portal, dealId, [])?.typeId;
        if (!typeId) return;
        const stages = await bitrix.rpaStage.listForType(typeId);
        // без стадий закрытую заявку не отличить: отчёт записался бы в неё
        if (!stages.length) throw new Error('Битрикс не отдал стадии процесса «Поставка»');
        const query = buildSupplyRpaFilter(portal, dealId, stages, serviceSmartId);
        if (!query) return;
        const response = await bitrix.rpaItem.list({ typeId: query.typeId, filter: query.filter });
        // отказ Битрикса может прийти ответом без `result`
        const items = response?.result?.items;
        if (!items) throw new Error('Битрикс не отдал список заявок');
        if (!isLate()) dispatch(supplyReportActions.setRpaId(pickSupplyRpaId(items)));
    } catch (error) {
        console.warn('supply-report: открытая заявка RPA не проверена', error);
        if (!isLate()) dispatch(supplyReportActions.rpaSearchFailed());
    }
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

/** Поставщик и номер счёта, с которыми печатается отчёт: сменились за время формирования — отчёт устарел. */
const printedPairOf = (state: RootState): string =>
    JSON.stringify([state.documentProvider.current?.id ?? null, printedInvoiceNumberOf(state.supplyReport.items)]);

/**
 * Процесс поставки заявкой RPA: сама заявка, файлы, таймлайн по участникам.
 * Отдаёт номер заявки и то, что до неё не дошло (документы на Диск, контакты,
 * состав в ленте): сервер из-за этого не отказывает, а менеджеру об этом нужно
 * знать.
 */
const startSupplyProcess = async (
    state: RootState,
    reportFile: string,
): Promise<Pick<SupplyGenerateResult, 'rpaId' | 'warnings'>> => {
    const request = buildInitSupplyRequest(state, reportFile, supplyFilesOf(state));
    // раньше шаг молча пропускался: галка стоит, заявки нет, менеджер не знает
    if (!request) {
        throw new Error(`Отчёт сформирован, но процесс поставки не запущен. ${SUPPLY_REPORT_NO_CONTENT}`);
    }
    const {
        id_rpa: rpaId,
        openRequestWarning,
        diskWarning,
        contactsWarning,
        timelineWarning,
    } = await helper.initSupply(request);
    return {
        rpaId,
        warnings: [openRequestWarning, diskWarning, contactsWarning, timelineWarning].flatMap(text =>
            text?.trim() ? [text.trim()] : [],
        ),
    };
};

/**
 * «Сформировать отчёт»: ждём выбор в блоке «Клиент», который ещё пишется в
 * компанию (после отказа Битрикса на экране снова прежнее значение) → блокер →
 * имя «Менеджера ОП» для строки «Менеджер»
 * (поле компании хранит ID; не прочитался — печатается ID, как раньше) →
 * слепок → generate-document → при включённом процессе init-supply (заявка
 * RPA, файлы, таймлайн по участникам). Облегчённая передача заявку не
 * создаёт: сервисную сделку делает окно передачи (features/service-handover).
 */
export const generateSupplyReport = (): AppThunk<Promise<boolean>> => async (dispatch, getState) => {
    await settleCompanyChoices();
    const state = getState();
    const blocker = supplyReportBlocker(state) ?? newVariantBlocker(state);
    if (blocker) {
        dispatch(supplyReportActions.generateFailed(blocker));
        return false;
    }
    const managerName = await dispatch(resolveSupplyManagerName());
    // Незаполненное не блокирует (как у договора), если портал не включил
    // строгий режим: пустые места отчёта бэк заполняет прочерками, список
    // недостающего виден под кнопкой. Ни реквизит
    // клиента, ни ранее созданный договор не нужны; null здесь — только если
    // главную строку не разобрать по каталогу.
    const request = buildSupplyReportGenerateRequest(getState(), managerName);
    if (!request) {
        dispatch(supplyReportActions.generateFailed(SUPPLY_REPORT_NO_CONTENT));
        return false;
    }
    dispatch(supplyReportActions.generateStarted());
    // из того же состояния, что и запрос (после ожидания «Менеджера ОП»)
    const printedPair = printedPairOf(getState());
    const printedInvoiceNumber = printedInvoiceNumberOf(getState().supplyReport.items);
    try {
        // приложенный файл ещё пишется: после отчёта окно уходит в сделку и оборвало бы запись
        await settleSupplyFiles();
        await dispatch(saveSnapshot());
        const { result } = await helper.generate(request);
        const isProcessByRpa = state.supplyReport.needProcess && !selectIsLightHandover(state);
        // файлы сделки уходят в заявку ссылкой: её временный ключ обновляется прямо перед запросом
        if (isProcessByRpa) await dispatch(refreshSupplyFileLinks());
        const process = isProcessByRpa ? await startSupplyProcess(getState(), result.file) : { rpaId: null, warnings: [] };
        dispatch(
            supplyReportActions.generateDone({
                ...process,
                link: result.link,
                file: result.file,
                printedInvoiceNumber,
            }),
        );
        // пока отчёт формировался, сменили поставщика или выдан новый счёт: результат уже прежний
        if (printedPairOf(getState()) !== printedPair) dispatch(supplyReportActions.generateStale());
        return true;
    } catch (error) {
        dispatch(supplyReportActions.generateFailed(errorText(error, 'отчёт не сформирован')));
        return false;
    }
};
