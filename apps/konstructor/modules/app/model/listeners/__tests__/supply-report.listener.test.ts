import { beforeEach, describe, expect, it, vi } from 'vitest';
import { combineReducers, configureStore, createListenerMiddleware } from '@reduxjs/toolkit';

const mocks = vi.hoisted(() => ({
    form: vi.fn(),
    updateDeal: vi.fn(),
    readChoice: vi.fn(),
    writeChoice: vi.fn(),
}));
vi.mock('@/modules/entities/supply-report-document/lib/api/supply-report-helper', () => ({
    SupplyReportHelper: class {
        form = mocks.form;
    },
}));
// запрос формы считается по сборке — здесь сборка не нужна
vi.mock('@/modules/entities/supply-report-document/lib/build-supply-report-request', async importOriginal => ({
    ...(await importOriginal<typeof import('@/modules/entities/supply-report-document/lib/build-supply-report-request')>()),
    buildSupplyFormRequest: () => ({ domain: 'gsirk.bitrix24.ru' }),
}));
vi.mock('@/modules/entities/deal/lib/service/deal-update.service', () => ({ updateDeal: mocks.updateDeal }));
// номер, выданный без этой вкладки, проверяет invoice-number-reload.test.ts: здесь сделка не перечитывается
vi.mock('@/modules/entities/deal/lib/service/deal-read.service', () => ({ readDeal: async () => null }));
// слепка сделки на сервере нет: дописывать поставщика и номер некуда
vi.mock('@workspace/nest-konstructor-api', async importOriginal => ({
    ...(await importOriginal<typeof import('@workspace/nest-konstructor-api')>()),
    customAxios: async () => ({ found: false, deal: null }),
}));
vi.mock('@/modules/entities/provider/lib/api/provider-settings-helper', () => ({
    ProviderSettingsHelper: class {
        readChoice = mocks.readChoice;
        writeChoice = mocks.writeChoice;
    },
}));

import { appActions, appReducer, type InitApp } from '@/modules/app/model/AppSlice';
import type { AppStore } from '@/modules/app/model/store';
import { contractDocumentReducer } from '@/modules/entities/contract-document';
import { adoptIssuedInvoiceNumber, offerDocumentReducer } from '@/modules/entities/offer-document';
import { initPortal, portalReducer, type Portal } from '@/modules/entities/portal';
import {
    documentProviderReducer,
    documentProvidertAC,
    setCurrentProvider,
    type Provider,
} from '@/modules/entities/provider';
import { snapshotReducer } from '@/modules/entities/snapshot/model/SnapshotSlice';
import type { InvoiceNumberOwner } from '@/modules/entities/snapshot';
import {
    fetchSupplyForm,
    pickSupplyOption,
    selectItemToValue,
    setSupplyValue,
    supplyReportActions,
    supplyReportReducer,
} from '@/modules/entities/supply-report-document';
import {
    GARANT_SUPPLY_DEAL_FIELDS,
    NO,
    YES,
    supplyFormItems,
} from '@/modules/entities/supply-report-document/lib/__fixtures__/supply-deal-fields';
import { restoreSupplyDraft } from '@/modules/entities/supply-report-document/model/SupplyFieldThunk';
import { setupProviderChangeListener } from '../start-store-listeners';
import { setupSupplyReportListeners } from '../supply-report.listener';

/**
 * Номер счёта в открытой форме отчёта о поставке идёт за номером текущего
 * поставщика: сменили поставщика или выдали счёт — подстановка пересчитана,
 * номер, введённый менеджером, на месте.
 */

const DEAL_ID = 37898;
const A = { id: '1', rqId: '1', name: 'Гарант-Специалист', withTax: false } as Provider;
const B = { id: '2', rqId: '2', name: 'Гарант-Юг', withTax: false } as Provider;
const PORTAL = {
    bitrixDeal: { bitrixfields: GARANT_SUPPLY_DEAL_FIELDS },
    company: { bitrixfields: [{ code: 'op_source_select', bitrixId: 'OP_SOURCE_SELECT', items: [] }] },
} as unknown as Portal;
const INVOICE_DONE = { UF_CRM_IS_INVOICE_DONE: '10706' };
const OWNED_BY_A: InvoiceNumberOwner = { number: 'Г3-1', providerId: A.id };

interface StoreInput {
    deal?: Record<string, string>;
    company?: Record<string, string>;
    owner?: InvoiceNumberOwner | null;
    current?: Provider;
}

const makeStore = ({ deal = {}, company, owner = null, current = A }: StoreInput = {}) => {
    const listeners = createListenerMiddleware();
    const store = configureStore({
        reducer: combineReducers({
            app: appReducer,
            portal: portalReducer,
            documentProvider: documentProviderReducer,
            snapshot: snapshotReducer,
            offerDocument: offerDocumentReducer,
            contractDocument: contractDocumentReducer,
            supplyReport: supplyReportReducer,
        }),
        preloadedState: {
            // слепок сделки уже прочитан
            snapshot: { ...snapshotReducer(undefined, { type: '@@init' }), status: 'none', invoiceNumberOwner: owner },
        },
        middleware: getDefault =>
            getDefault({ serializableCheck: false, immutableCheck: false }).prepend(listeners.middleware),
    });
    setupSupplyReportListeners(listeners);
    setupProviderChangeListener(listeners);
    store.dispatch(
        appActions.setAppData({
            domain: 'gsirk.bitrix24.ru',
            dealId: DEAL_ID,
            user: { ID: '5' },
            deal: { ID: String(DEAL_ID), ...deal },
            company: company ?? null,
        } as unknown as InitApp),
    );
    store.dispatch(initPortal.fulfilled(PORTAL, 'req', { domain: 'gsirk.bitrix24.ru', deal: null }));
    store.dispatch(documentProvidertAC.setFetched({ providers: [A, B], currentId: current.id }));
    // тип полного стора нужен только для dispatch thunk'ов: срезов здесь меньше
    return store as unknown as AppStore;
};

const openForm = (store: AppStore) => store.dispatch(fetchSupplyForm());
/** Отчёт сформирован: в нём напечатан этот номер счёта. */
const reportDone = (store: AppStore, printedInvoiceNumber: string) =>
    store.dispatch(supplyReportActions.generateDone({ link: 'https://report', rpaId: null, printedInvoiceNumber }));
const numberInForm = (store: AppStore) =>
    store.getState().supplyReport.items.find(item => item.code === 'invoice_number')?.value;

beforeEach(() => {
    vi.resetAllMocks();
    mocks.form.mockImplementation(async () => ({ supply: supplyFormItems() }));
    mocks.updateDeal.mockResolvedValue(undefined);
    mocks.writeChoice.mockResolvedValue(undefined);
});

describe('отчёт открыт, поставщика сменили', () => {
    it('номер прежнего поставщика уходит из поля, вернули прежнего — снова на месте', async () => {
        const store = makeStore({ deal: { ...INVOICE_DONE, UF_CRM_INVOICE_NUMBER: 'Г3-1' }, owner: OWNED_BY_A });
        await openForm(store);
        expect(numberInForm(store)).toBe('Г3-1');

        await store.dispatch(setCurrentProvider(B.id));
        expect(numberInForm(store)).toBe('');

        await store.dispatch(setCurrentProvider(A.id));
        expect(numberInForm(store)).toBe('Г3-1');
    });

    it('чей номер, известно не было: смена поставщика закрепляет его за прежним и убирает из поля', async () => {
        const store = makeStore({ deal: { ...INVOICE_DONE, UF_CRM_INVOICE_NUMBER: 'Г3-1' } });
        await openForm(store);
        expect(numberInForm(store)).toBe('Г3-1');

        await store.dispatch(setCurrentProvider(B.id));
        expect(numberInForm(store)).toBe('');
    });

    it('номер в закрытой ответом «Нет» группе тоже не достаётся другому поставщику', async () => {
        const store = makeStore({ deal: { ...INVOICE_DONE, UF_CRM_INVOICE_NUMBER: 'Г3-1' }, owner: OWNED_BY_A });
        await openForm(store);
        await store.dispatch(pickSupplyOption('is_invoice_done', selectItemToValue(NO)));

        await store.dispatch(setCurrentProvider(B.id));
        await store.dispatch(pickSupplyOption('is_invoice_done', selectItemToValue(YES)));
        expect(numberInForm(store)).toBe('');
    });

    it('номер, введённый менеджером, остаётся, даже если совпал с номером сделки', async () => {
        for (const typed of ['№ Г3-1 от 23.12.2026', 'Г3-1']) {
            const store = makeStore({ deal: { ...INVOICE_DONE, UF_CRM_INVOICE_NUMBER: 'Г3-1' }, owner: OWNED_BY_A });
            await openForm(store);
            store.dispatch(setSupplyValue('invoice_number', typed));

            await store.dispatch(setCurrentProvider(B.id));
            expect(numberInForm(store)).toBe(typed);
            expect(store.getState().supplyReport.draft).toEqual({ invoice_number: typed });
        }
    });
});

describe('отчёт открыт, выдан счёт', () => {
    const issue = (store: AppStore, number: string, providerId = A.id) =>
        store.dispatch(adoptIssuedInvoiceNumber({ number, providerId, isWrittenByServer: true }));

    it('поле было пустым: номер появляется', async () => {
        const store = makeStore({ deal: INVOICE_DONE });
        await openForm(store);
        expect(numberInForm(store)).toBe('');

        await issue(store, 'Г3-1');
        expect(numberInForm(store)).toBe('Г3-1');
    });

    it('стоял номер прежнего счёта: заменяется, готовый отчёт устарел', async () => {
        const store = makeStore({ deal: { ...INVOICE_DONE, UF_CRM_INVOICE_NUMBER: 'Г3-1' }, owner: OWNED_BY_A });
        await openForm(store);
        reportDone(store, 'Г3-1');

        await issue(store, 'Г3-2');
        expect(numberInForm(store)).toBe('Г3-2');
        expect(store.getState().supplyReport.generate.status).toBe('idle');
    });

    it('счёт выдан после смены поставщика: в поле номер нового', async () => {
        const store = makeStore({ deal: { ...INVOICE_DONE, UF_CRM_INVOICE_NUMBER: 'Г3-1' }, owner: OWNED_BY_A });
        await openForm(store);
        await store.dispatch(setCurrentProvider(B.id));

        await issue(store, 'Г1-7', B.id);
        expect(numberInForm(store)).toBe('Г1-7');
    });

    it('ответ «Нет»: номер ждёт ответа «Да», готовый отчёт остаётся', async () => {
        const store = makeStore();
        await openForm(store);
        reportDone(store, '');

        await issue(store, 'Г3-1');
        expect(numberInForm(store)).toBe('');
        expect(store.getState().supplyReport.generate.status).toBe('done');
    });

    it('номер скрыт ответом «Нет»: подстановка новая, готовый отчёт остаётся', async () => {
        const store = makeStore({ deal: { ...INVOICE_DONE, UF_CRM_INVOICE_NUMBER: 'Г3-1' }, owner: OWNED_BY_A });
        await openForm(store);
        await store.dispatch(pickSupplyOption('is_invoice_done', selectItemToValue(NO)));
        reportDone(store, '');

        await issue(store, 'Г3-2');
        expect(numberInForm(store)).toBe('Г3-2');
        expect(store.getState().supplyReport.generate.status).toBe('done');
    });

    it('отчёт напечатан с номером, затем ответ сменили на «Нет»: новый счёт делает отчёт устаревшим', async () => {
        const store = makeStore({ deal: { ...INVOICE_DONE, UF_CRM_INVOICE_NUMBER: 'Г3-1' }, owner: OWNED_BY_A });
        await openForm(store);
        reportDone(store, 'Г3-1');
        await store.dispatch(pickSupplyOption('is_invoice_done', selectItemToValue(NO)));
        expect(store.getState().supplyReport.generate.status).toBe('done');

        await issue(store, 'Г3-2');
        expect(store.getState().supplyReport.generate.status).toBe('idle');
    });

    it('введённый менеджером номер и готовый с ним отчёт остаются', async () => {
        const store = makeStore({ deal: INVOICE_DONE });
        await openForm(store);
        store.dispatch(setSupplyValue('invoice_number', '№ 5'));
        reportDone(store, '№ 5');

        await issue(store, 'Г3-1');
        expect(numberInForm(store)).toBe('№ 5');
        expect(store.getState().supplyReport.generate.status).toBe('done');
    });

    it('подстановка в стёртое поле правкой не считается: в черновик и в сделку она не идёт', async () => {
        const store = makeStore({ deal: INVOICE_DONE });
        await openForm(store);
        store.dispatch(setSupplyValue('invoice_number', '№ 5'));
        store.dispatch(setSupplyValue('invoice_number', ''));

        await issue(store, 'Г3-1');
        expect(numberInForm(store)).toBe('Г3-1');
        store.dispatch(setSupplyValue('situation_comments', 'Звонить после 15:00'));
        expect(store.getState().supplyReport.draft).toEqual({});
        expect(mocks.updateDeal).not.toHaveBeenCalled();

        // следующий счёт снова обновляет подстановку
        await issue(store, 'Г3-2');
        expect(numberInForm(store)).toBe('Г3-2');
    });
});

describe('отчёт готов, в компании сменили поле', () => {
    it.each([
        ['поле печатает отчёт (источник): он устарел', { UF_CRM_OP_SOURCE_SELECT: '2' }, 'idle'],
        ['значение то же: отчёт остаётся', { UF_CRM_OP_SOURCE_SELECT: '1' }, 'done'],
        ['название компании в отчёт не идёт: он остаётся', { TITLE: 'ООО Ромашка-2' }, 'done'],
    ])('%s', async (_case, patch, status) => {
        const store = makeStore({ company: { ID: '7', TITLE: 'ООО Ромашка', UF_CRM_OP_SOURCE_SELECT: '1' } });
        await openForm(store);
        reportDone(store, '');
        store.dispatch(appActions.patchCompany(patch));
        expect(store.getState().supplyReport.generate.status).toBe(status);
    });
});

describe('форму открывают у другого поставщика', () => {
    const input: StoreInput = { deal: { ...INVOICE_DONE, UF_CRM_INVOICE_NUMBER: 'Г3-1' }, owner: OWNED_BY_A, current: B };

    it('номер из поля сделки принадлежит прежнему: поле пустое, и после раскладки пустого черновика тоже', async () => {
        const store = makeStore(input);
        await openForm(store);
        expect(numberInForm(store)).toBe('');

        store.dispatch(restoreSupplyDraft({}));
        expect(numberInForm(store)).toBe('');
    });

    it('номер, который менеджер ввёл в этом же блоке раньше, на месте', async () => {
        const store = makeStore(input);
        store.dispatch(restoreSupplyDraft({ invoice_number: '№ 5 от 23.12.2026' }));
        await openForm(store);
        expect(numberInForm(store)).toBe('№ 5 от 23.12.2026');
    });
});
