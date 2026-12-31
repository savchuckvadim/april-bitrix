import type { AppThunk } from '@/modules/app/model/store';
// прямыми путями: модуль берут слушатели оболочки, баррель сервисного периода тянет слепок
import { writePeriodField } from '../../service-offer/model/PeriodFieldThunk';
import { selectOpenPeriod, selectPeriodValues } from '../../service-offer/model/period-fields.selectors';
import { selectIsCurrentPeriod } from '../../service-offer/model/period.selectors';
import { supplyDealWrite } from '../lib/supply-deal-value.util';
import { buildSupplyDraft, normalizeSupplyDraft, supplyDraftFiles } from '../lib/supply-draft.util';
import { supplyFieldStore } from '../lib/supply-field-store.util';
import {
    printedInvoiceNumberOf,
    supplyInvoiceNumberPatch,
    supplyNumberDefaultPatch,
    withSupplyNumberDefaults,
} from '../lib/supply-number-defaults.util';
import { supplyDealFieldsOf, supplyNumberSourcesOf, supplyStoredSourceOf } from '../lib/supply-sources.util';
import { withReplacedSupplyDraft } from '../lib/supply-stored-values.util';
import type { SupplyFormItem } from './dto';
import { persistSupplyDraft } from './SupplyDraftThunk';
import { saveSupplyFile } from './SupplyFileThunk';
import { supplyReportActions } from './SupplyReportSlice';

/**
 * Правка блока «Поставка» и где она остаётся: поле сделки — в сделке,
 * остальное — в черновике слепка. Модуль лёгкий: его берут слушатели
 * оболочки (восстановление черновика, запись в созданную сделку).
 */

/**
 * Черновик по открытой форме: правленные менеджером поля, которым нет места
 * в сделке, и имена файлов сделки. Форма не открыта — черновик остаётся тем,
 * что пришёл из слепка.
 */
const refreshSupplyDraft = (): AppThunk<void> => (dispatch, getState) => {
    const state = getState();
    const { formStatus, items, touched, draft } = state.supplyReport;
    if (formStatus !== 'ready') return;
    dispatch(
        supplyReportActions.setDraft({
            ...supplyDraftFiles(draft),
            ...buildSupplyDraft(items, supplyDealFieldsOf(state), touched),
        }),
    );
};

/**
 * Правка поля менеджером. Ответ «Да» на «Создавался ли Договор / Счет»
 * открывает группу, и в её пустое поле «Дата и номер» подставляется номер,
 * который уже есть в сделке. Подставленный номер — не правка менеджера: его
 * нет в черновике, при следующем открытии он берётся из сделки заново.
 */
export const setSupplyValue =
    (code: string, value: SupplyFormItem['value']): AppThunk<void> =>
    (dispatch, getState) => {
        dispatch(supplyReportActions.setValue({ code, value }));
        dispatch(supplyReportActions.touch(code));
        const state = getState();
        const patch = supplyNumberDefaultPatch(state.supplyReport.items, code, supplyNumberSourcesOf(state));
        if (patch) {
            dispatch(supplyReportActions.setValue(patch));
            dispatch(supplyReportActions.untouch(patch.code));
        }
        dispatch(refreshSupplyDraft());
    };

/**
 * Номер счёта, положенный текущему поставщику, сменился (другой поставщик,
 * выдан счёт), а форма открыта: подстановка пересчитывается, отчёт, в котором
 * напечатан прежний номер, устарел. Введённый менеджером номер остаётся.
 */
export const refreshSupplyInvoiceNumber =
    (previousNumber: string): AppThunk<void> =>
    (dispatch, getState) => {
        const state = getState();
        const { formStatus, items, touched, generate } = state.supplyReport;
        if (formStatus !== 'ready') return;
        const patch = supplyInvoiceNumberPatch(items, touched, previousNumber, supplyNumberSourcesOf(state));
        if (!patch) return;
        dispatch(supplyReportActions.setValue(patch));
        dispatch(supplyReportActions.untouch(patch.code));
        // после формирования ответ могли сменить: в готовом отчёте стоит номер, с которым он собран
        const printed = generate.status === 'done' ? generate.printedInvoiceNumber : printedInvoiceNumberOf(items);
        if (printedInvoiceNumberOf(getState().supplyReport.items) !== printed) {
            dispatch(supplyReportActions.generateStale());
        }
    };

/**
 * Поле формы → сделка (в следующем периоде отдела сервиса — его смарт), когда
 * менеджер ушёл с поля (вариант списка — сразу при выборе), тем же путём, что
 * блок «Сделка и поставка». Поле, которому нет места в сделке, тогда же уходит
 * в слепок сделки черновиком. Записано уже то
 * же самое — запроса нет. Пока поле пишется, новый выбор ждёт: после записи
 * уходит последний. Ошибка записи видна в блоке, пока это поле не запишут,
 * значение на экране остаётся.
 */
export const saveSupplyField =
    (code: string): AppThunk<Promise<void>> =>
    async (dispatch, getState) => {
        const state = getState();
        const dealId = state.app.dealId;
        const item = state.supplyReport.items.find(entry => entry.code === code);
        if (!dealId || !item || selectIsCurrentPeriod(state)) return;
        if (state.supplyReport.saving.includes(code)) {
            dispatch(supplyReportActions.fieldResaveQueued(code));
            return;
        }
        const period = selectOpenPeriod(state);
        const write = supplyDealWrite(item, supplyDealFieldsOf(state), selectPeriodValues(state));
        if (write) {
            dispatch(supplyReportActions.fieldSaving(code));
            const written = await dispatch(writePeriodField({ dealId, code, value: write.value, period }));
            // пока поле писалось, открыли другой период: у его блока свои значения и отметки
            if (selectOpenPeriod(getState()) !== period) return;
            if (written.kind !== 'saved') {
                const reason = written.kind === 'failed' ? `: ${written.error}` : '';
                const message = `Поле «${item.name}» не записано в сделку${reason}`;
                console.warn('supply-report: поле не записано в сделку', code, reason);
                dispatch(supplyReportActions.fieldSaveFailed({ code, message }));
            } else {
                dispatch(supplyReportActions.fieldSaved(code));
            }
        } else if (state.supplyReport.saveErrors[code]) {
            dispatch(supplyReportActions.fieldSaved(code));
        }
        if (!getState().supplyReport.saveErrors[code]) await dispatch(persistSupplyDraft(code));
        if (getState().supplyReport.resaveQueued.includes(code)) {
            dispatch(supplyReportActions.fieldResaveTaken(code));
            await dispatch(saveSupplyField(code));
        }
    };

/** Выбор варианта списка: в форму и сразу в сделку. */
export const pickSupplyOption =
    (code: string, value: SupplyFormItem['value']): AppThunk<Promise<void>> =>
    async dispatch => {
        dispatch(setSupplyValue(code, value));
        await dispatch(saveSupplyField(code));
    };

/**
 * Сделка создана из компании или создан элемент следующего периода: правленные
 * менеджером поля блока, которые живут там, дописываются в него, приложенные
 * файлы тоже. До этого писать было некуда; поля черновика уходят со слепком,
 * который пишет сама отправка.
 */
export const flushSupplyFields = (): AppThunk<Promise<void>> => async (dispatch, getState) => {
    const state = getState();
    const fields = supplyDealFieldsOf(state);
    const { items, touched } = state.supplyReport;
    for (const code of touched) {
        const item = items.find(entry => entry.code === code);
        if (!item || supplyFieldStore(fields, item) !== 'deal') continue;
        await dispatch(item.type === 'file' ? saveSupplyFile(code) : saveSupplyField(code));
    }
};

/**
 * Черновик из слепка сделки или периода сервисного отдела: заменяет прежний
 * целиком (слепок без черновика даёт пустой). Форма уже открыта — поля
 * черновика берут его значения или возвращаются к сделке и умолчаниям формы,
 * поля сделки не трогаются.
 */
export const restoreSupplyDraft =
    (raw: unknown): AppThunk<void> =>
    (dispatch, getState) => {
        dispatch(supplyReportActions.draftRestored(normalizeSupplyDraft(raw)));
        const state = getState();
        const { formStatus, items, defaults } = state.supplyReport;
        if (formStatus !== 'ready') return;
        const replaced = withReplacedSupplyDraft(items, defaults, supplyStoredSourceOf(state));
        dispatch(supplyReportActions.formLoaded(withSupplyNumberDefaults(replaced, supplyNumberSourcesOf(state))));
    };
