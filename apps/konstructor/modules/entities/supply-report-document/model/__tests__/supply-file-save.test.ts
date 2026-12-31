import { configureStore, type UnknownAction } from '@reduxjs/toolkit';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { APP_DEP, appReducer } from '@/modules/app/model/AppSlice';
import type { RootState } from '@/modules/app/model/store';
import { GARANT_SUPPLY_DEAL_FIELDS, supplyFormItems } from '../../lib/__fixtures__/supply-deal-fields';
import { SUPPLY_FILE_UNNAMED, supplyFileNameOf } from '../../lib/supply-file-value.util';
import { selectSupplySaveError } from '../selectors';
import { supplyReportReducer } from '../SupplyReportSlice';
import { flushSupplyFieldsToDeal, restoreSupplyDraft } from '../SupplyFieldThunk';
import { pickSupplyFile, refreshSupplyFileLinks } from '../SupplyFileThunk';
import { fetchSupplyForm } from '../SupplyReportThunk';

/**
 * Договор и счёт блока «Поставка» остаются в сделке: приложили, закрыли
 * конструктор, открыли заново — файл на месте (сделка 226943, gsr).
 */

const mocks = vi.hoisted(() => ({
    writeDealFile: vi.fn<(dealId: number, key: string, file: unknown) => Promise<void>>(),
    removeDealFile: vi.fn<(dealId: number, key: string, fileId: number) => Promise<void>>(),
    readDeal: vi.fn<(dealId: number) => Promise<Record<string, unknown> | null>>(),
    form: vi.fn(),
    saveSnapshot: vi.fn<() => boolean>(),
}));

vi.mock('../../lib/api/supply-report-helper', () => ({
    SupplyReportHelper: class {
        form = mocks.form;
    },
}));
vi.mock('../../../deal/lib/service/deal-file.service', () => ({
    writeDealFile: mocks.writeDealFile,
    removeDealFile: mocks.removeDealFile,
}));
vi.mock('../../../deal/lib/service/deal-read.service', () => ({ readDeal: mocks.readDeal }));
vi.mock('../../../snapshot/model/SnapshotThunk', () => ({
    saveSnapshot: () => async () => mocks.saveSnapshot(),
}));
vi.mock('../../lib/supply-contacts.util', async importOriginal => ({
    ...(await importOriginal<typeof import('../../lib/supply-contacts.util')>()),
    // FileReader есть только в браузере
    fileToBase64: async (file: File) => `base64:${file.name}`,
}));
vi.mock('../../lib/build-supply-report-request', async importOriginal => ({
    ...(await importOriginal<typeof import('../../lib/build-supply-report-request')>()),
    buildSupplyFormRequest: () => ({ domain: 'gsr.bitrix24.ru' }),
}));

const DEAL_ID = 226943;
const KEY = 'UF_CRM_CURRENT_CONTRACT';

/** Файловое поле, как его отдаёт crm.deal.get. */
const dealFile = (id: number, auth = 'k1') => ({
    id,
    showUrl: `/bitrix/components/bitrix/crm.deal.show/show_file.php?auth=${auth}&ownerId=${DEAL_ID}&fileId=${id}`,
    downloadUrl: `/bitrix/components/bitrix/crm.deal.show/show_file.php?auth=${auth}&ownerId=${DEAL_ID}&fileId=${id}&download=1`,
});

interface StateInput {
    deal?: Record<string, unknown> | null;
    department?: APP_DEP;
    period?: 'deal' | 'smart';
}

const stateOf = ({ deal = {}, department = APP_DEP.SALES, period = 'deal' }: StateInput = {}): RootState => {
    const app = appReducer(undefined, { type: '@@init' });
    return {
        app: {
            ...app,
            department,
            domain: 'gsr.bitrix24.ru',
            dealId: deal ? DEAL_ID : null,
            bitrix: { ...app.bitrix, deal: deal ? { ID: DEAL_ID, ...deal } : null },
        },
        portal: { current: { bitrixDeal: { bitrixfields: GARANT_SUPPLY_DEAL_FIELDS } } },
        serviceOffer: { mode: period, smartId: period === 'smart' ? 77 : null },
        contractDocument: { contractNumber: '' },
        documentProvider: { current: { id: '1' } },
        snapshot: { provider: null, invoiceNumberOwner: null, rememberedInvoiceOwners: [], saveError: null },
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

const openForm = async (store: Store) => {
    mocks.form.mockResolvedValue({ supply: supplyFormItems() });
    await store.dispatch(fetchSupplyForm());
};
const contractOf = (store: Store) =>
    store.getState().supplyReport.items.find(item => item.code === 'current_contract')!;
const file = (name: string) => ({ name }) as File;

beforeEach(() => {
    vi.clearAllMocks();
    mocks.writeDealFile.mockResolvedValue(undefined);
    mocks.removeDealFile.mockResolvedValue(undefined);
    mocks.readDeal.mockResolvedValue({ ID: DEAL_ID, [KEY]: dealFile(501) });
    mocks.saveSnapshot.mockReturnValue(true);
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});

describe('файл блока «Поставка» живёт в сделке', () => {
    it('приложенный файл сразу пишется в сделку; при новом открытии он на месте с именем', async () => {
        const store = makeStore(stateOf());
        await openForm(store);

        await store.dispatch(pickSupplyFile('current_contract', file('договор 123.docx')));

        expect(mocks.writeDealFile).toHaveBeenCalledWith(DEAL_ID, KEY, {
            filename: 'договор 123.docx',
            base64: 'base64:договор 123.docx',
        });
        expect(store.getState().app.bitrix.deal?.[KEY]).toEqual(dealFile(501));
        expect(store.getState().supplyReport.saving).toEqual([]);
        expect(supplyFileNameOf(contractOf(store))).toBe('договор 123.docx');
        // имени Битрикс не отдаёт: его помнит слепок сделки
        expect(store.getState().supplyReport.draft).toEqual({
            current_contract: { fileId: 501, name: 'договор 123.docx' },
        });
        expect(mocks.saveSnapshot).toHaveBeenCalledTimes(1);

        const reopened = makeStore(stateOf({ deal: { [KEY]: dealFile(501) } }));
        reopened.dispatch(restoreSupplyDraft(JSON.parse(JSON.stringify(store.getState().supplyReport.draft))));
        await openForm(reopened);
        expect(contractOf(reopened).value).toEqual({ ...dealFile(501), name: 'договор 123.docx' });
        expect(reopened.getState().supplyReport.files).toEqual({});
    });

    it('файл заменили в карточке сделки: прежнее имя к нему не относится', async () => {
        const store = makeStore(stateOf({ deal: { [KEY]: dealFile(900) } }));
        store.dispatch(restoreSupplyDraft({ current_contract: { fileId: 501, name: 'старый.docx' } }));
        await openForm(store);
        expect(supplyFileNameOf(contractOf(store))).toBe(SUPPLY_FILE_UNNAMED);
    });

    it('слепок пришёл после открытия формы: файл получает имя', async () => {
        const store = makeStore(stateOf({ deal: { [KEY]: dealFile(501) } }));
        await openForm(store);
        store.dispatch(restoreSupplyDraft({ current_contract: { fileId: 501, name: 'договор 123.docx' } }));
        expect(supplyFileNameOf(contractOf(store))).toBe('договор 123.docx');
    });

    it('убрали файл: он уходит и из формы, и из сделки', async () => {
        const store = makeStore(stateOf({ deal: { [KEY]: dealFile(501) } }));
        store.dispatch(restoreSupplyDraft({ current_contract: { fileId: 501, name: 'договор 123.docx' } }));
        await openForm(store);
        mocks.readDeal.mockResolvedValue({ ID: DEAL_ID, [KEY]: null });

        await store.dispatch(pickSupplyFile('current_contract', null));

        expect(mocks.removeDealFile).toHaveBeenCalledWith(DEAL_ID, KEY, 501);
        expect(contractOf(store).value).toBeNull();
        expect(store.getState().app.bitrix.deal?.[KEY]).toBeNull();
        expect(store.getState().supplyReport.draft).toEqual({});
    });

    it('файл не убрался: ошибка видна, файл возвращается в форму', async () => {
        const store = makeStore(stateOf({ deal: { [KEY]: dealFile(501) } }));
        await openForm(store);

        await store.dispatch(pickSupplyFile('current_contract', null));

        expect(selectSupplySaveError(store.getState())).toContain('не убран из сделки');
        expect(contractOf(store).value).toMatchObject({ id: 501 });
    });

    it('Битрикс ответил без ошибки, но файла в сделке нет: менеджер это видит, файл остаётся в форме', async () => {
        const store = makeStore(stateOf());
        await openForm(store);
        mocks.readDeal.mockResolvedValue({ ID: DEAL_ID, [KEY]: null });

        await store.dispatch(pickSupplyFile('current_contract', file('договор.docx')));

        expect(selectSupplySaveError(store.getState())).toContain('Битрикс не принял файл');
        expect(store.getState().supplyReport.files.current_contract?.filename).toBe('договор.docx');
        expect(mocks.saveSnapshot).not.toHaveBeenCalled();
    });

    it('сделка после записи не прочиталась: файл записан, ошибки нет', async () => {
        const store = makeStore(stateOf());
        await openForm(store);
        mocks.readDeal.mockResolvedValue(null);

        await store.dispatch(pickSupplyFile('current_contract', file('договор.docx')));

        expect(selectSupplySaveError(store.getState())).toBeNull();
        expect(supplyFileNameOf(contractOf(store))).toBe('договор.docx');
    });

    it('пока файл пишется, выбрали другой: после записи уходит последний', async () => {
        const store = makeStore(stateOf());
        await openForm(store);
        let release: () => void = () => undefined;
        mocks.writeDealFile.mockImplementationOnce(() => new Promise<void>(resolve => (release = resolve)));

        const first = store.dispatch(pickSupplyFile('current_contract', file('первый.docx')));
        await vi.waitFor(() => expect(mocks.writeDealFile).toHaveBeenCalledTimes(1));
        await store.dispatch(pickSupplyFile('current_contract', file('второй.docx')));
        release();
        await first;

        expect(mocks.writeDealFile.mock.calls.map(call => (call[2] as { filename: string }).filename)).toEqual([
            'первый.docx',
            'второй.docx',
        ]);
        expect(store.getState().supplyReport.draft).toEqual({
            current_contract: { fileId: 501, name: 'второй.docx' },
        });
    });

    it('без сделки файл ждёт в форме и дописывается в созданную', async () => {
        const store = makeStore(stateOf({ deal: null }));
        await openForm(store);
        await store.dispatch(pickSupplyFile('current_contract', file('договор.docx')));
        expect(mocks.writeDealFile).not.toHaveBeenCalled();

        store.dispatch({ type: 'app/setDealId', payload: DEAL_ID });
        store.dispatch({ type: 'app/setDeal', payload: { ID: DEAL_ID } });
        await store.dispatch(flushSupplyFieldsToDeal());
        expect(mocks.writeDealFile).toHaveBeenCalledTimes(1);
    });

    it('следующий период отдела сервиса файлов действующей сделки не трогает', async () => {
        const store = makeStore(
            stateOf({ deal: { [KEY]: dealFile(501) }, department: APP_DEP.SERVICE, period: 'smart' }),
        );
        await openForm(store);
        // файл текущего периода в форме будущего не показан
        expect(supplyFileNameOf(contractOf(store))).toBe('');

        await store.dispatch(pickSupplyFile('current_contract', file('новый.docx')));
        expect(mocks.writeDealFile).not.toHaveBeenCalled();
        expect(store.getState().supplyReport.files.current_contract?.filename).toBe('новый.docx');
    });
});

describe('ссылки на файлы перед отправкой', () => {
    it('ключ в ссылке обновляется, имя остаётся', async () => {
        const store = makeStore(stateOf({ deal: { [KEY]: dealFile(501, 'old') } }));
        store.dispatch(restoreSupplyDraft({ current_contract: { fileId: 501, name: 'договор 123.docx' } }));
        await openForm(store);
        mocks.readDeal.mockResolvedValue({ ID: DEAL_ID, [KEY]: dealFile(501, 'fresh') });

        await store.dispatch(refreshSupplyFileLinks());

        expect(contractOf(store).value).toEqual({ ...dealFile(501, 'fresh'), name: 'договор 123.docx' });
    });

    it('файлы приложены в этой сессии или их нет: сделка не читается', async () => {
        const store = makeStore(stateOf());
        await openForm(store);
        await store.dispatch(refreshSupplyFileLinks());
        expect(mocks.readDeal).not.toHaveBeenCalled();
    });

    it('сделка не прочиталась: остаются прежние ссылки', async () => {
        const store = makeStore(stateOf({ deal: { [KEY]: dealFile(501, 'old') } }));
        await openForm(store);
        mocks.readDeal.mockResolvedValue(null);
        await store.dispatch(refreshSupplyFileLinks());
        expect(contractOf(store).value).toMatchObject(dealFile(501, 'old'));
    });
});
