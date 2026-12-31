import { configureStore, type UnknownAction } from '@reduxjs/toolkit';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { APP_DEP, appReducer } from '@/modules/app/model/AppSlice';
import type { RootState } from '@/modules/app/model/store';
import { serviceOfferActions, serviceOfferReducer } from '../../../service-offer/model/ServiceOfferSlice';
import { GARANT_SUPPLY_DEAL_FIELDS, supplyFormItems } from '../../lib/__fixtures__/supply-deal-fields';
import { supplyFilesOf } from '../../lib/build-supply-report-request';
import { SUPPLY_FILE_UNNAMED, supplyFileNameOf } from '../../lib/supply-file-value.util';
import { selectSupplySaveError } from '../selectors';
import { supplyReportReducer } from '../SupplyReportSlice';
import { flushSupplyFields, restoreSupplyDraft } from '../SupplyFieldThunk';
import { pickSupplyFile, refreshSupplyFileLinks, settleSupplyFiles } from '../SupplyFileThunk';
import { fetchSupplyForm } from '../SupplyReportThunk';

/**
 * Договор и счёт блока «Поставка» остаются в сделке: приложили, закрыли
 * конструктор, открыли заново — файл на месте (сделка 226943, gsr).
 */

const mocks = vi.hoisted(() => ({
    writeDealFile: vi.fn<(dealId: number, key: string, file: unknown) => Promise<void>>(),
    removeDealFile: vi.fn<(dealId: number, key: string, fileId: number) => Promise<void>>(),
    readDeal: vi.fn<(dealId: number) => Promise<Record<string, unknown> | null>>(),
    readItem: vi.fn<() => Promise<Record<string, unknown>>>(),
    updateItem: vi.fn<(ref: unknown, data: Record<string, unknown>) => Promise<void>>(),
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
vi.mock('../../../service-offer/lib/service/service-offer-item.service', async importOriginal => ({
    ...(await importOriginal<typeof import('../../../service-offer/lib/service/service-offer-item.service')>()),
    readServiceOfferItem: mocks.readItem,
    updateServiceOfferItem: mocks.updateItem,
}));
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

const SMART_ID = 77;
const SMART_TYPE_ID = 1042;
const SMART_CAMEL = 'ufCrm11SodsCurrentContract';
const SMART_KEY = 'UF_CRM_11_SODS_CURRENT_CONTRACT';
/** Файловое поле смарта, как его отдаёт crm.item.get. */
const smartFile = (id: number) => ({
    id,
    url: `https://gsr.bitrix24.ru/bitrix/services/main/ajax.php?fileId=${id}`,
    urlMachine: `https://gsr.bitrix24.ru/rest/crm.controller.item.getFile.json?auth=k1&fileId=${id}`,
});
const SMART_FIELDS = GARANT_SUPPLY_DEAL_FIELDS.filter(field => field.code === 'current_contract').map(field => ({
    ...field,
    bitrixfielditems: [],
    bitrixId: '11_SODS_CURRENT_CONTRACT',
    bitrixCamelId: SMART_CAMEL,
}));

interface StateInput {
    deal?: Record<string, unknown> | null;
    /** Отдел сервиса: какой период открыт; не задан — отдел продаж */
    period?: 'deal' | 'smart';
    smartId?: number | null;
    smartValues?: Record<string, unknown>;
}

const serviceOfferOf = ({ period, smartId = SMART_ID, smartValues = {} }: StateInput) =>
    serviceOfferReducer(
        undefined,
        serviceOfferActions.periodOpened({
            hasSnapshot: true,
            ...(period === 'smart'
                ? { mode: 'smart', smartId, fields: SMART_FIELDS, values: smartValues }
                : { mode: 'deal' }),
        }),
    );

const stateOf = (input: StateInput = {}): RootState => {
    const { deal = {}, period } = input;
    const department = period ? APP_DEP.SERVICE : APP_DEP.SALES;
    const app = appReducer(undefined, { type: '@@init' });
    return {
        app: {
            ...app,
            department,
            domain: 'gsr.bitrix24.ru',
            dealId: deal ? DEAL_ID : null,
            bitrix: { ...app.bitrix, deal: deal ? { ID: DEAL_ID, ...deal } : null },
        },
        portal: {
            current: {
                bitrixDeal: { bitrixfields: GARANT_SUPPLY_DEAL_FIELDS },
                smarts: [{ type: 'service_offer', entityTypeId: SMART_TYPE_ID }],
            },
        },
        serviceOffer: serviceOfferOf(input),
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
            serviceOffer: serviceOfferReducer(current.serviceOffer, action),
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
    mocks.updateItem.mockResolvedValue(undefined);
    mocks.readItem.mockResolvedValue({ id: SMART_ID, [SMART_CAMEL]: smartFile(801) });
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

    it('файл ещё пишется: отчёт его дожидается', async () => {
        let finish: () => void = () => undefined;
        mocks.writeDealFile.mockReturnValue(
            new Promise<void>(resolve => {
                finish = resolve;
            }),
        );
        const store = makeStore(stateOf());
        await openForm(store);
        const writing = store.dispatch(pickSupplyFile('current_contract', file('договор 123.docx')));
        await vi.waitFor(() => expect(mocks.writeDealFile).toHaveBeenCalled());

        const waited = vi.fn();
        const waiting = settleSupplyFiles().then(waited);
        await new Promise(resolve => setTimeout(resolve, 0));
        expect(waited).not.toHaveBeenCalled();

        finish();
        await Promise.all([writing, waiting]);
        expect(waited).toHaveBeenCalled();
    });

    it('файл заявки: записанный в сделку помечен, незаписанный уходит без пометки', async () => {
        const store = makeStore(stateOf());
        await openForm(store);
        await store.dispatch(pickSupplyFile('current_contract', file('договор 123.docx')));
        const sent = { code: 'current_contract', filename: 'договор 123.docx', base64: 'base64:договор 123.docx' };
        expect(supplyFilesOf(store.getState())).toEqual([{ ...sent, isStored: true }]);

        mocks.writeDealFile.mockRejectedValueOnce(new Error('нет места'));
        await store.dispatch(pickSupplyFile('current_contract', file('договор 124.docx')));
        expect(supplyFilesOf(store.getState())).toEqual([
            { code: 'current_contract', filename: 'договор 124.docx', base64: 'base64:договор 124.docx' },
        ]);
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

    it('файл заменяли, а Битрикс молча оставил прежний: менеджер видит сбой, имя нового к прежнему не приклеивается', async () => {
        const store = makeStore(stateOf({ deal: { [KEY]: dealFile(501) } }));
        store.dispatch(restoreSupplyDraft({ current_contract: { fileId: 501, name: 'старый.docx' } }));
        await openForm(store);

        await store.dispatch(pickSupplyFile('current_contract', file('новый.docx')));

        expect(selectSupplySaveError(store.getState())).toContain('Битрикс не принял файл');
        expect(store.getState().supplyReport.draft).toEqual({
            current_contract: { fileId: 501, name: 'старый.docx' },
        });
    });

    it('файл записался, но сделка не перечиталась: «Убрать» находит его в Битриксе и удаляет', async () => {
        const store = makeStore(stateOf());
        await openForm(store);
        mocks.readDeal.mockResolvedValueOnce(null);
        await store.dispatch(pickSupplyFile('current_contract', file('договор.docx')));

        mocks.readDeal.mockResolvedValueOnce({ ID: DEAL_ID, [KEY]: dealFile(501) });
        mocks.readDeal.mockResolvedValueOnce({ ID: DEAL_ID, [KEY]: null });
        await store.dispatch(pickSupplyFile('current_contract', null));

        expect(mocks.removeDealFile).toHaveBeenCalledWith(DEAL_ID, KEY, 501);
        expect(selectSupplySaveError(store.getState())).toBeNull();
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
        // у каждого записанного файла в Битриксе свой id
        mocks.readDeal.mockResolvedValueOnce({ ID: DEAL_ID, [KEY]: dealFile(501) });
        mocks.readDeal.mockResolvedValue({ ID: DEAL_ID, [KEY]: dealFile(502) });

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
            current_contract: { fileId: 502, name: 'второй.docx' },
        });
    });

    it('без сделки файл ждёт в форме и дописывается в созданную', async () => {
        const store = makeStore(stateOf({ deal: null }));
        await openForm(store);
        await store.dispatch(pickSupplyFile('current_contract', file('договор.docx')));
        expect(mocks.writeDealFile).not.toHaveBeenCalled();

        store.dispatch({ type: 'app/setDealId', payload: DEAL_ID });
        store.dispatch({ type: 'app/setDeal', payload: { ID: DEAL_ID } });
        await store.dispatch(flushSupplyFields());
        expect(mocks.writeDealFile).toHaveBeenCalledTimes(1);
    });

});

describe('файл следующего периода отдела сервиса живёт в его смарте', () => {
    it('файл ложится в элемент смарта, файл действующей сделки остаётся прежним', async () => {
        const store = makeStore(stateOf({ deal: { [KEY]: dealFile(501) }, period: 'smart' }));
        await openForm(store);
        // файл текущего периода в форме будущего не показан
        expect(supplyFileNameOf(contractOf(store))).toBe('');

        await store.dispatch(pickSupplyFile('current_contract', file('новый.docx')));

        expect(mocks.updateItem).toHaveBeenCalledWith(
            expect.objectContaining({ entityTypeId: SMART_TYPE_ID, smartId: SMART_ID }),
            { [SMART_CAMEL]: ['новый.docx', 'base64:новый.docx'] },
        );
        expect(mocks.writeDealFile).not.toHaveBeenCalled();
        expect(store.getState().app.bitrix.deal?.[KEY]).toEqual(dealFile(501));
        expect(store.getState().supplyReport.draft).toEqual({ current_contract: { fileId: 801, name: 'новый.docx' } });
    });

    it('при новом открытии файл на месте, бэк получит адрес для скачивания', async () => {
        const store = makeStore(stateOf({ period: 'smart', smartValues: { [SMART_KEY]: smartFile(801) } }));
        store.dispatch(restoreSupplyDraft({ current_contract: { fileId: 801, name: 'новый.docx' } }));
        await openForm(store);
        expect(contractOf(store).value).toEqual({
            id: 801,
            showUrl: smartFile(801).url,
            downloadUrl: '',
            urlMachine: smartFile(801).urlMachine,
            name: 'новый.docx',
        });
    });

    it('файл убирается из смарта, сделка не меняется', async () => {
        const store = makeStore(
            stateOf({ deal: { [KEY]: dealFile(501) }, period: 'smart', smartValues: { [SMART_KEY]: smartFile(801) } }),
        );
        await openForm(store);
        mocks.readItem.mockResolvedValue({ id: SMART_ID, [SMART_CAMEL]: null });

        await store.dispatch(pickSupplyFile('current_contract', null));

        expect(mocks.updateItem).toHaveBeenCalledWith(expect.anything(), { [SMART_CAMEL]: '' });
        expect(mocks.removeDealFile).not.toHaveBeenCalled();
        expect(selectSupplySaveError(store.getState())).toBeNull();
    });

    it('сбой записи в смарт называет следующий период', async () => {
        const store = makeStore(stateOf({ period: 'smart' }));
        await openForm(store);
        mocks.updateItem.mockRejectedValueOnce(new Error('нет прав'));
        await store.dispatch(pickSupplyFile('current_contract', file('новый.docx')));
        expect(selectSupplySaveError(store.getState())).toContain('не записан в следующий период: нет прав');
    });

    it('элемента смарта ещё нет: файл ждёт в форме и дописывается в созданный', async () => {
        const store = makeStore(stateOf({ period: 'smart', smartId: null }));
        await openForm(store);
        await store.dispatch(pickSupplyFile('current_contract', file('новый.docx')));
        expect(mocks.updateItem).not.toHaveBeenCalled();
        expect(mocks.writeDealFile).not.toHaveBeenCalled();

        store.dispatch(serviceOfferActions.setSmartId(SMART_ID));
        await store.dispatch(flushSupplyFields());
        expect(mocks.updateItem).toHaveBeenCalledTimes(1);
    });

    it('пока файл писался, открыли текущий период: его форма и черновик о файле не знают', async () => {
        const store = makeStore(stateOf({ deal: { [KEY]: dealFile(501) }, period: 'smart' }));
        await openForm(store);
        let release: () => void = () => undefined;
        mocks.updateItem.mockImplementationOnce(() => new Promise<void>(resolve => (release = resolve)));

        const writing = store.dispatch(pickSupplyFile('current_contract', file('новый.docx')));
        await vi.waitFor(() => expect(mocks.updateItem).toHaveBeenCalledTimes(1));
        store.dispatch(serviceOfferActions.periodOpened({ mode: 'deal', hasSnapshot: true }));
        release();
        await writing;

        expect(store.getState().supplyReport).toMatchObject({ draft: {}, files: {}, saveErrors: {} });
        expect(store.getState().app.bitrix.deal?.[KEY]).toEqual(dealFile(501));
        expect(mocks.saveSnapshot).not.toHaveBeenCalled();
    });

    it('в текущем периоде отчёт не делают: ни файлы сделки, ни её слепок блок не меняет', async () => {
        const store = makeStore(stateOf({ deal: { [KEY]: dealFile(501) }, period: 'deal' }));
        await openForm(store);
        await store.dispatch(pickSupplyFile('current_contract', file('новый.docx')));
        expect(mocks.writeDealFile).not.toHaveBeenCalled();
        expect(mocks.saveSnapshot).not.toHaveBeenCalled();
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
