import { configureStore, type UnknownAction } from '@reduxjs/toolkit';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { appReducer } from '@/modules/app/model/AppSlice';
import type { RootState } from '@/modules/app/model/store';
import { GARANT_SUPPLY_DEAL_FIELDS, YES, supplyFormItems } from '../../lib/__fixtures__/supply-deal-fields';
import { selectItemToValue } from '../../lib/supply-form.util';
import { supplyReportActions, supplyReportReducer } from '../SupplyReportSlice';
import {
    fetchSupplyForm,
    pickSupplyOption,
    restoreSupplyDraft,
    saveSupplyField,
    setSupplyValue,
} from '../SupplyReportThunk';

/**
 * Блок «Поставка» сохраняется: поля с полем сделки пишутся в сделку по уходу с
 * поля (вариант — сразу) и читаются из неё при открытии, номер счёта живёт в
 * черновике слепка (сделка 38342, april-garant).
 */

const mocks = vi.hoisted(() => ({
    updateDeal: vi.fn<(dealId: number, fieldKey: string, value: string | number) => Promise<void>>(),
    form: vi.fn(),
}));

vi.mock('../../lib/api/supply-report-helper', () => ({
    SupplyReportHelper: class {
        form = mocks.form;
    },
}));
vi.mock('../../../deal/lib/service/deal-update.service', () => ({ updateDeal: mocks.updateDeal }));
// область формы и запрос формы считаются по сборке — здесь сборка не нужна
vi.mock('../../lib/build-supply-report-request', async importOriginal => ({
    ...(await importOriginal<typeof import('../../lib/build-supply-report-request')>()),
    supplyFormScope: () => ({ clientType: 'org', contractType: 'service', supplyType: 'internet' }),
    buildSupplyFormRequest: () => ({ domain: 'april-garant.bitrix24.ru' }),
}));

const DEAL_ID = 38342;

const stateOf = (deal: Record<string, unknown>, contractNumber = ''): RootState => {
    const app = appReducer(undefined, { type: '@@init' });
    return {
        app: { ...app, domain: 'april-garant.bitrix24.ru', dealId: DEAL_ID, bitrix: { ...app.bitrix, deal: { ID: DEAL_ID, ...deal } } },
        portal: { current: { bitrixDeal: { bitrixfields: GARANT_SUPPLY_DEAL_FIELDS } } },
        contractDocument: { contractNumber },
        supplyReport: supplyReportReducer(undefined, { type: '@@init' }),
    } as unknown as RootState;
};

const makeStore = (state: RootState) =>
    configureStore({
        reducer: (current: RootState = state, action: UnknownAction): RootState => ({
            ...current,
            app: appReducer(current.app, action),
            supplyReport: supplyReportReducer(current.supplyReport, action),
        }),
    });

type Store = ReturnType<typeof makeStore>;

/** Открытая форма: бэк отдал умолчания, сохранённое из сделки и черновика легло поверх. */
const openForm = async (store: Store) => {
    mocks.form.mockResolvedValue({ supply: supplyFormItems() });
    await store.dispatch(fetchSupplyForm());
};

const valueOf = (store: Store, code: string) =>
    store.getState().supplyReport.items.find(item => item.code === code)?.value;

beforeEach(() => {
    mocks.updateDeal.mockReset();
    mocks.updateDeal.mockResolvedValue(undefined);
    mocks.form.mockReset();
});

describe('блок «Поставка» сохраняется в сделку', () => {
    it('дата продажи по уходу с поля пишется в сделку и видна при повторном открытии', async () => {
        const store = makeStore(stateOf({}));
        await openForm(store);

        store.dispatch(setSupplyValue('sale_date', '2026-12-23'));
        await store.dispatch(saveSupplyField('sale_date'));

        expect(mocks.updateDeal).toHaveBeenCalledWith(DEAL_ID, 'UF_CRM_SALE_DATE', '2026-12-23');
        expect(store.getState().app.bitrix.deal?.UF_CRM_SALE_DATE).toBe('2026-12-23');
        expect(store.getState().supplyReport.savingField).toBeNull();

        // повторный уход с поля без правки запроса не делает
        await store.dispatch(saveSupplyField('sale_date'));
        expect(mocks.updateDeal).toHaveBeenCalledTimes(1);

        // сделку открыли заново: значение читается из сделки
        const reopened = makeStore(stateOf({ UF_CRM_SALE_DATE: '2026-12-23T03:00:00+03:00' }));
        await openForm(reopened);
        expect(valueOf(reopened, 'sale_date')).toBe('2026-12-23');
    });

    it('«Создавался ли Счёт»: ответ сразу в сделку, номер счёта остаётся в черновике', async () => {
        const store = makeStore(stateOf({ UF_CRM_INVOICE_NUMBER: '1012-5922' }));
        await openForm(store);

        await store.dispatch(pickSupplyOption('is_invoice_done', selectItemToValue(YES)));

        expect(mocks.updateDeal.mock.calls).toEqual([[DEAL_ID, 'UF_CRM_IS_INVOICE_DONE', 10706]]);
        expect(valueOf(store, 'invoice_number')).toBe('1012-5922');
        expect(store.getState().supplyReport.draft).toEqual({ invoice_number: '1012-5922' });
    });

    it('«Создавался ли Договор»: подставленный номер пишется в сделку следом за ответом', async () => {
        const store = makeStore(stateOf({}, '17'));
        await openForm(store);

        await store.dispatch(pickSupplyOption('is_contract_done', selectItemToValue(YES)));

        expect(mocks.updateDeal.mock.calls).toEqual([
            [DEAL_ID, 'UF_CRM_IS_CONTRACT_DONE', 10694],
            [DEAL_ID, 'UF_CRM_CONTRACT_NUMBER', '17'],
        ]);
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

    it('сбой записи виден в блоке, значение на экране остаётся', async () => {
        mocks.updateDeal.mockRejectedValue(new Error('Network Error'));
        const store = makeStore(stateOf({}));
        await openForm(store);

        store.dispatch(setSupplyValue('situation_comments', 'Звонить после 15:00'));
        await store.dispatch(saveSupplyField('situation_comments'));

        expect(store.getState().supplyReport.saveError).toBe('Network Error');
        expect(store.getState().supplyReport.savingField).toBeNull();
        expect(valueOf(store, 'situation_comments')).toBe('Звонить после 15:00');
    });

    it('черновик из слепка ложится в уже открытую форму, поля сделки не трогает', async () => {
        const store = makeStore(stateOf({ UF_CRM_SALE_DATE: '2026-12-22T03:00:00+03:00' }));
        await openForm(store);

        store.dispatch(restoreSupplyDraft({ invoice_number: '№ 5', sale_date: '2020-01-01' }));

        expect(valueOf(store, 'invoice_number')).toBe('№ 5');
        expect(valueOf(store, 'sale_date')).toBe('2026-12-22');
    });

    it('без сделки запись не уходит', async () => {
        const store = makeStore({ ...stateOf({}), app: { ...stateOf({}).app, dealId: null } } as RootState);
        store.dispatch(supplyReportActions.formLoaded(supplyFormItems()));

        store.dispatch(setSupplyValue('sale_date', '2026-12-23'));
        await store.dispatch(saveSupplyField('sale_date'));

        expect(mocks.updateDeal).not.toHaveBeenCalled();
    });
});
