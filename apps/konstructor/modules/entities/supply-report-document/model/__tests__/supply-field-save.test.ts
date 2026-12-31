import { configureStore, createListenerMiddleware, type UnknownAction } from '@reduxjs/toolkit';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { appActions, appReducer } from '@/modules/app/model/AppSlice';
import { setupSupplyReportListeners } from '@/modules/app/model/listeners/supply-report.listener';
import type { AppThunk, RootState } from '@/modules/app/model/store';
import { GARANT_SUPPLY_DEAL_FIELDS, NO, YES, supplyFormItems } from '../../lib/__fixtures__/supply-deal-fields';
import { selectItemToValue } from '../../lib/supply-form.util';
import { selectSupplySaveError } from '../selectors';
import { supplyReportActions, supplyReportReducer } from '../SupplyReportSlice';
import {
    flushSupplyFields,
    pickSupplyOption,
    restoreSupplyDraft,
    saveSupplyField,
    setSupplyValue,
} from '../SupplyFieldThunk';
import { fetchSupplyForm } from '../SupplyReportThunk';

/**
 * Блок «Поставка» сохраняется: поля с полем сделки пишутся в сделку по уходу с
 * поля (вариант — сразу) и читаются из неё при открытии, номер счёта и
 * варианты без пары на портале живут в черновике слепка (сделка 38342,
 * april-garant).
 */

const mocks = vi.hoisted(() => ({
    updateDeal: vi.fn<(dealId: number, fieldKey: string, value: string | number) => Promise<void>>(),
    form: vi.fn(),
    saveSnapshot: vi.fn<() => boolean>(),
}));

vi.mock('../../lib/api/supply-report-helper', () => ({
    SupplyReportHelper: class {
        form = mocks.form;
    },
}));
vi.mock('../../../deal/lib/service/deal-update.service', () => ({ updateDeal: mocks.updateDeal }));
// запись слепка сделки: сборки здесь нет, важно, когда и сколько раз она уходит;
// записанный черновик отмечает она сама, как и настоящая
vi.mock('../../../snapshot/model/SnapshotThunk', () => ({
    saveSnapshot: (): AppThunk<Promise<boolean>> => async (dispatch, getState) => {
        const isSaved = mocks.saveSnapshot();
        if (isSaved) dispatch(supplyReportActions.draftSaved(getState().supplyReport.draft));
        return isSaved;
    },
}));
// запрос формы считается по сборке — здесь сборка не нужна
vi.mock('../../lib/build-supply-report-request', async importOriginal => ({
    ...(await importOriginal<typeof import('../../lib/build-supply-report-request')>()),
    buildSupplyFormRequest: () => ({ domain: 'april-garant.bitrix24.ru' }),
}));

const DEAL_ID = 38342;

const stateOf = (deal: Record<string, unknown> | null, contractNumber = ''): RootState => {
    const app = appReducer(undefined, { type: '@@init' });
    return {
        app: {
            ...app,
            domain: 'april-garant.bitrix24.ru',
            dealId: deal ? DEAL_ID : null,
            bitrix: { ...app.bitrix, deal: deal ? { ID: DEAL_ID, ...deal } : null },
        },
        portal: { current: { bitrixDeal: { bitrixfields: GARANT_SUPPLY_DEAL_FIELDS } } },
        contractDocument: { contractNumber },
        documentProvider: { current: { id: '1' } },
        snapshot: { provider: null, invoiceNumberOwner: null, rememberedInvoiceOwners: [] },
        supplyReport: supplyReportReducer(undefined, { type: '@@init' }),
    } as unknown as RootState;
};

const makeStore = (state: RootState) => {
    const listeners = createListenerMiddleware();
    const store = configureStore({
        reducer: (current: RootState = state, action: UnknownAction): RootState => ({
            ...current,
            app: appReducer(current.app, action),
            supplyReport: supplyReportReducer(current.supplyReport, action),
        }),
        middleware: getDefault => getDefault().prepend(listeners.middleware),
    });
    setupSupplyReportListeners(listeners);
    return store;
};

type Store = ReturnType<typeof makeStore>;

/** Открытая форма: бэк отдал умолчания, сохранённое из сделки и черновика легло поверх. */
const openForm = async (store: Store) => {
    mocks.form.mockResolvedValue({ supply: supplyFormItems() });
    await store.dispatch(fetchSupplyForm());
};

const valueOf = (store: Store, code: string) =>
    store.getState().supplyReport.items.find(item => item.code === code)?.value;

const settle = async () => {
    for (let step = 0; step < 10; step += 1) await new Promise(resolve => setTimeout(resolve, 0));
};

beforeEach(() => {
    mocks.updateDeal.mockReset();
    mocks.updateDeal.mockResolvedValue(undefined);
    mocks.form.mockReset();
    mocks.saveSnapshot.mockReset();
    mocks.saveSnapshot.mockReturnValue(true);
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});

describe('блок «Поставка» сохраняется в сделку', () => {
    it('дата продажи по уходу с поля пишется в сделку и видна при повторном открытии', async () => {
        const store = makeStore(stateOf({}));
        await openForm(store);

        store.dispatch(setSupplyValue('sale_date', '2026-12-23'));
        await store.dispatch(saveSupplyField('sale_date'));

        expect(mocks.updateDeal).toHaveBeenCalledWith(DEAL_ID, 'UF_CRM_SALE_DATE', '2026-12-23');
        expect(store.getState().app.bitrix.deal?.UF_CRM_SALE_DATE).toBe('2026-12-23');
        expect(store.getState().supplyReport.saving).toEqual([]);

        // повторный уход с поля без правки запроса не делает
        await store.dispatch(saveSupplyField('sale_date'));
        expect(mocks.updateDeal).toHaveBeenCalledTimes(1);

        // сделку открыли заново: значение читается из сделки
        const reopened = makeStore(stateOf({ UF_CRM_SALE_DATE: '2026-12-23T03:00:00+03:00' }));
        await openForm(reopened);
        expect(valueOf(reopened, 'sale_date')).toBe('2026-12-23');
    });

    it('«Создавался ли Счёт»: ответ сразу в сделку; номер счёта из сделки в черновик не идёт, пока его не правили', async () => {
        const store = makeStore(stateOf({ UF_CRM_INVOICE_NUMBER: '1012-5922' }));
        await openForm(store);

        await store.dispatch(pickSupplyOption('is_invoice_done', selectItemToValue(YES)));

        expect(mocks.updateDeal.mock.calls).toEqual([[DEAL_ID, 'UF_CRM_IS_INVOICE_DONE', 10706]]);
        expect(valueOf(store, 'invoice_number')).toBe('1012-5922');
        // при новом счёте отчёт возьмёт свежий номер из сделки, а не этот
        expect(store.getState().supplyReport.draft).toEqual({});

        store.dispatch(setSupplyValue('invoice_number', '№ 1012-5922 от 23.12.2026'));
        expect(store.getState().supplyReport.draft).toEqual({ invoice_number: '№ 1012-5922 от 23.12.2026' });
    });

    it('«Создавался ли Договор»: пишется только ответ, подставленный номер остаётся подстановкой', async () => {
        const store = makeStore(stateOf({}, '17'));
        await openForm(store);

        await store.dispatch(pickSupplyOption('is_contract_done', selectItemToValue(YES)));

        expect(valueOf(store, 'contract_number')).toBe('17');
        expect(mocks.updateDeal.mock.calls).toEqual([[DEAL_ID, 'UF_CRM_IS_CONTRACT_DONE', 10694]]);
    });

    it('сохранённый выбор менеджера не перетирается умолчаниями при открытии', async () => {
        const store = makeStore(
            stateOf({ UF_CRM_IS_INVOICE_DONE: '10706', UF_CRM_INVOICE_NUMBER: '1012-5922', UF_CRM_INVOICE_RESULT: '10712' }),
        );
        store.dispatch(restoreSupplyDraft({ invoice_number: '№ 1012-5922 от 23.12.2026' }));
        await openForm(store);

        expect(valueOf(store, 'is_invoice_done')).toMatchObject({ code: 'yes' });
        expect(valueOf(store, 'invoice_number')).toBe('№ 1012-5922 от 23.12.2026');
        expect(valueOf(store, 'invoice_result')).toMatchObject({ code: 'in_progress' });
        expect(mocks.updateDeal).not.toHaveBeenCalled();
    });

    it('«Дата и номер» счёта уходит в слепок сделки сразу после правки, второй раз то же не пишется', async () => {
        const store = makeStore(stateOf({ UF_CRM_IS_INVOICE_DONE: '10706' }));
        await openForm(store);

        store.dispatch(setSupplyValue('invoice_number', '№ 7 от 31.12.2026'));
        await store.dispatch(saveSupplyField('invoice_number'));
        expect(mocks.saveSnapshot).toHaveBeenCalledTimes(1);
        expect(store.getState().supplyReport.saving).toEqual([]);

        await store.dispatch(saveSupplyField('invoice_number'));
        expect(mocks.saveSnapshot).toHaveBeenCalledTimes(1);
        // поле сделки слепка не касается
        store.dispatch(setSupplyValue('sale_date', '2026-12-31'));
        await store.dispatch(saveSupplyField('sale_date'));
        expect(mocks.saveSnapshot).toHaveBeenCalledTimes(1);

        // конструктор открыли заново: номер пришёл из слепка, писать его снова незачем
        const reopened = makeStore(stateOf({ UF_CRM_IS_INVOICE_DONE: '10706' }));
        reopened.dispatch(restoreSupplyDraft(store.getState().supplyReport.draft));
        await openForm(reopened);
        expect(valueOf(reopened, 'invoice_number')).toBe('№ 7 от 31.12.2026');
        await reopened.dispatch(saveSupplyField('invoice_number'));
        expect(mocks.saveSnapshot).toHaveBeenCalledTimes(1);
    });

    it('слепок не записался: ошибка в блоке, следующий уход с поля повторяет запись', async () => {
        const store = makeStore(stateOf({ UF_CRM_IS_INVOICE_DONE: '10706' }));
        await openForm(store);
        mocks.saveSnapshot.mockReturnValueOnce(false);

        store.dispatch(setSupplyValue('invoice_number', '№ 7'));
        await store.dispatch(saveSupplyField('invoice_number'));
        expect(selectSupplySaveError(store.getState())).toContain('не сохранено');

        await store.dispatch(saveSupplyField('invoice_number'));
        expect(selectSupplySaveError(store.getState())).toBeNull();
        expect(mocks.saveSnapshot).toHaveBeenCalledTimes(2);
    });

    it('поле скрытой группы сохраняет значение в черновике', async () => {
        const store = makeStore(stateOf({}));
        await openForm(store);

        await store.dispatch(pickSupplyOption('is_invoice_done', selectItemToValue(YES)));
        store.dispatch(setSupplyValue('invoice_number', '№ 7'));
        await store.dispatch(pickSupplyOption('is_invoice_done', selectItemToValue(NO)));

        expect(store.getState().supplyReport.draft).toEqual({ invoice_number: '№ 7' });
    });

    it('сбой записи виден в блоке, значение на экране остаётся', async () => {
        mocks.updateDeal.mockRejectedValue(new Error('Network Error'));
        const store = makeStore(stateOf({}));
        await openForm(store);

        store.dispatch(setSupplyValue('situation_comments', 'Звонить после 15:00'));
        await store.dispatch(saveSupplyField('situation_comments'));

        const error = selectSupplySaveError(store.getState());
        expect(error).toContain('не записано в сделку: Network Error');
        expect(store.getState().supplyReport.saving).toEqual([]);
        expect(valueOf(store, 'situation_comments')).toBe('Звонить после 15:00');

        // другое поле записалось: о несохранённом экран всё ещё говорит
        mocks.updateDeal.mockResolvedValue(undefined);
        store.dispatch(setSupplyValue('sale_date', '2026-12-23'));
        await store.dispatch(saveSupplyField('sale_date'));
        expect(selectSupplySaveError(store.getState())).toBe(error);

        await store.dispatch(saveSupplyField('situation_comments'));
        expect(selectSupplySaveError(store.getState())).toBeNull();
    });

    it('поле не записалось, менеджер вернул прежнее значение: ошибки больше нет, лишней записи тоже', async () => {
        mocks.updateDeal.mockRejectedValueOnce(new Error('Network Error'));
        const store = makeStore(stateOf({ UF_CRM_SALE_DATE: '2026-12-22T03:00:00+03:00' }));
        await openForm(store);
        store.dispatch(setSupplyValue('sale_date', '2026-12-23'));
        await store.dispatch(saveSupplyField('sale_date'));
        expect(selectSupplySaveError(store.getState())).not.toBeNull();

        store.dispatch(setSupplyValue('sale_date', '2026-12-22'));
        await store.dispatch(saveSupplyField('sale_date'));

        expect(selectSupplySaveError(store.getState())).toBeNull();
        expect(mocks.updateDeal).toHaveBeenCalledTimes(1);
    });

    it('два быстрых выбора одного списка: в сделке остаётся последний, крутилка у поля до конца записи', async () => {
        let release: () => void = () => undefined;
        mocks.updateDeal.mockImplementationOnce(() => new Promise<void>(resolve => (release = resolve)));
        const store = makeStore(stateOf({}));
        await openForm(store);

        const first = store.dispatch(pickSupplyOption('is_contract_done', selectItemToValue(YES)));
        await settle();
        expect(store.getState().supplyReport.saving).toEqual(['is_contract_done']);
        await store.dispatch(pickSupplyOption('is_contract_done', selectItemToValue(NO)));
        expect(mocks.updateDeal).toHaveBeenCalledTimes(1);

        release();
        await first;

        expect(mocks.updateDeal.mock.calls).toEqual([
            [DEAL_ID, 'UF_CRM_IS_CONTRACT_DONE', 10694],
            [DEAL_ID, 'UF_CRM_IS_CONTRACT_DONE', 10696],
        ]);
        expect(store.getState().supplyReport.saving).toEqual([]);
        expect(store.getState().app.bitrix.deal?.UF_CRM_IS_CONTRACT_DONE).toBe(10696);
    });

    it('черновик другого периода ложится в открытую форму; поля сделки не трогает, чужие значения уходят', async () => {
        const store = makeStore(stateOf({ UF_CRM_SALE_DATE: '2026-12-22T03:00:00+03:00' }));
        await openForm(store);
        store.dispatch(setSupplyValue('invoice_number', '№ 1 прошлого периода'));

        store.dispatch(restoreSupplyDraft({ sale_date: '2020-01-01' }));

        expect(valueOf(store, 'invoice_number')).toBe('');
        expect(valueOf(store, 'sale_date')).toBe('2026-12-22');

        store.dispatch(restoreSupplyDraft({ invoice_number: '№ 5' }));
        expect(valueOf(store, 'invoice_number')).toBe('№ 5');
        expect(store.getState().supplyReport.draft).toEqual({ invoice_number: '№ 5' });
    });
});

describe('работа из компании: сделки ещё нет', () => {
    it('правленные поля дописываются в сделку, когда она создана; умолчания и номер счёта — нет', async () => {
        const store = makeStore(stateOf(null));
        await openForm(store);

        store.dispatch(setSupplyValue('sale_date', '2026-12-23'));
        await store.dispatch(saveSupplyField('sale_date'));
        await store.dispatch(pickSupplyOption('is_invoice_done', selectItemToValue(YES)));
        store.dispatch(setSupplyValue('invoice_number', '№ 3'));
        expect(mocks.updateDeal).not.toHaveBeenCalled();

        // отправка сделки создала её и прочитала заново
        store.dispatch(appActions.setDeal({ ID: DEAL_ID } as never));
        await settle();

        expect(mocks.updateDeal.mock.calls).toEqual([
            [DEAL_ID, 'UF_CRM_SALE_DATE', '2026-12-23'],
            [DEAL_ID, 'UF_CRM_IS_INVOICE_DONE', 10706],
        ]);
        // номер счёта живёт в черновике: его запишет слепок сделки
        expect(store.getState().supplyReport.draft).toEqual({ invoice_number: '№ 3' });
    });

    it('одно поле в созданную сделку не записалось: видно какое, остальные дописаны', async () => {
        const store = makeStore(stateOf(null));
        await openForm(store);
        store.dispatch(setSupplyValue('sale_date', '2026-12-23'));
        store.dispatch(setSupplyValue('situation_comments', 'Звонить после 15:00'));
        const saleDate = store.getState().supplyReport.items.find(item => item.code === 'sale_date');
        mocks.updateDeal.mockRejectedValueOnce(new Error('Network Error'));

        store.dispatch(appActions.setDeal({ ID: DEAL_ID } as never));
        await settle();

        expect(mocks.updateDeal).toHaveBeenCalledTimes(2);
        expect(selectSupplySaveError(store.getState())).toBe(
            `Поле «${saleDate?.name}» не записано в сделку: Network Error`,
        );
    });

    it('в созданной сделке уже то же значение — повторной записи нет', async () => {
        const store = makeStore(stateOf(null));
        await openForm(store);
        store.dispatch(setSupplyValue('sale_date', '2026-12-23'));

        store.dispatch(appActions.setDeal({ ID: DEAL_ID, UF_CRM_SALE_DATE: '2026-12-23T03:00:00+03:00' } as never));
        await store.dispatch(flushSupplyFields());

        expect(mocks.updateDeal).not.toHaveBeenCalled();
    });
});
