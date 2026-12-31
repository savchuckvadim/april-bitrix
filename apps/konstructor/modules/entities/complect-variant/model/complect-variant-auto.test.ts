import { configureStore, type UnknownAction } from '@reduxjs/toolkit';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AppThunk, RootState } from '@/modules/app/model/store';
import { emptyCatalog } from '../../catalog/model/types';
import type { BitrixProductRow, KRow, RowSet } from '../../row-set';
import { rowSetActions, rowSetReducer } from '../../row-set/model/RowSetSlice';
import type { SnapshotV2 } from '../../snapshot/model/types';
import type { ComplectVariantItem } from '../lib/api/complect-variant-helper';
import { complectVariantActions, complectVariantReducer } from './ComplectVariantSlice';
import { buildAutoVariantTitle, ensureFirstVariant, startNewVariant } from './ComplectVariantThunk';
import type { Catalog, KSupply } from '../../catalog/model/types';
import { selectOfferComposition, selectOfferVariantParticipants } from './ComplectVariantSlice';
import { DEFAULT_COMPLECT_COMPOSITION, type ComplectComposition, type ComplectVariantRecordDto } from './dto';

/**
 * Автосоздание варианта и «Новый вариант». Сеть и слепок сделки подменены:
 * проверяются вызовы и итог в сторе. Слайсы вариантов и набора строк настоящие.
 */
const mocks = vi.hoisted(() => ({
    smartEntityTypeId: 5 as number | null,
    saveRecord:
        vi.fn<(snapshot: SnapshotV2, variantSmartId: number) => Promise<ComplectVariantRecordDto>>(),
    createItem:
        vi.fn<(entityTypeId: number, dealId: number, title: string) => Promise<ComplectVariantItem | null>>(),
    listRecords: vi.fn<(domain: string, dealId: number) => Promise<ComplectVariantRecordDto[]>>(),
    listItems: vi.fn<(entityTypeId: number, dealId: number) => Promise<ComplectVariantItem[]>>(),
    getComposition: vi.fn<(domain: string, dealId: number) => Promise<ComplectComposition | null>>(),
    saveComposition:
        vi.fn<(domain: string, dealId: number, settings: ComplectComposition | null) => Promise<void>>(),
    updateItemStage: vi.fn<(entityTypeId: number, itemId: number, stageId: string) => Promise<void>>(),
    writeProductRows:
        vi.fn<(entityTypeId: number, variantSmartId: number, rows: readonly BitrixProductRow[]) => Promise<void>>(),
    buildCurrentSnapshotV2: vi.fn<(state: RootState) => SnapshotV2 | null>(),
    restoreSnapshotRecord: vi.fn<(record: ComplectVariantRecordDto) => AppThunk<Promise<void>>>(),
    saveSnapshot: vi.fn<() => AppThunk<Promise<boolean>>>(),
}));

vi.mock('../lib/api/complect-variant-helper', () => ({
    ComplectVariantHelper: class {
        saveRecord = mocks.saveRecord;
        createItem = mocks.createItem;
        listRecords = mocks.listRecords;
        listItems = mocks.listItems;
        getComposition = mocks.getComposition;
        saveComposition = mocks.saveComposition;
        updateItemStage = mocks.updateItemStage;
        writeProductRows = mocks.writeProductRows;
    },
}));
vi.mock('../../snapshot', () => ({
    buildCurrentSnapshotV2: mocks.buildCurrentSnapshotV2,
    restoreSnapshotRecord: mocks.restoreSnapshotRecord,
    saveSnapshot: mocks.saveSnapshot,
}));
vi.mock('../../portal', () => ({
    getComplectVariantPbxSmartEntityId: () => mocks.smartEntityTypeId,
}));

const DOMAIN = 'portal.bitrix24.ru';
const DEAL_ID = 7;

const makeRecord = (variantSmartId: number, rows = ''): ComplectVariantRecordDto => ({
    id: variantSmartId * 10,
    dealId: DEAL_ID,
    userId: null,
    domain: DOMAIN,
    serviceSmartId: null,
    variantSmartId,
    templateId: null,
    favoriteId: null,
    isFavorite: null,
    dealName: null,
    app: null,
    global: null,
    currentComplect: null,
    od: null,
    result: null,
    contract: null,
    product: null,
    rows,
    regions: null,
    iskraConfig: null,
    ltOther: null,
    settings: null,
});

const SNAPSHOT: SnapshotV2 = {
    schemaVersion: 2,
    dealId: DEAL_ID,
    domain: DOMAIN,
    userId: 1,
    serviceSmartId: null,
    regionCode: '77',
    contractCode: null,
    supplyCode: null,
    general: { id: 'general', kind: 'general', rows: [], collapsed: false },
    alternative: [],
    templateId: null,
    savedAt: 'живое состояние',
};

const mainRow: KRow = {
    key: 'main',
    setId: 'general',
    role: 'main',
    productType: 'garant',
    refs: { complectCode: 'office', supplyCode: 'internet_1', contractCode: '12' },
    names: { name: 'Гарант-Офис', shortName: 'Гарант-Офис', alternativeName: null },
    price: {
        base: 100,
        current: 100,
        quantity: 1,
        month: 100,
        sum: 100,
        measure: { id: 1, code: 1, name: 'Месяц', type: 12 },
        discount: { percent: 1, amount: 0, current: 'percent' },
    },
};

const generalWithMain: RowSet = { id: 'general', kind: 'general', rows: [mainRow], collapsed: false };

const makeStore = (
    options: { withMain?: boolean; dealId?: number | null; catalog?: Catalog } = {},
) => {
    const { withMain = true, dealId = DEAL_ID, catalog = emptyCatalog() } = options;
    const rowSet = rowSetReducer(undefined, { type: '@@init' });
    const initial = {
        app: { dealId, domain: DOMAIN },
        portal: { current: null },
        catalog: { catalog, loading: 'idle', error: null },
        serviceOffer: { switching: false },
        rowSet: rowSetReducer(
            rowSet,
            rowSetActions.restore({
                general: withMain ? generalWithMain : rowSet.general,
                alternative: [],
            }),
        ),
        complectVariant: complectVariantReducer(undefined, { type: '@@init' }),
    } as RootState;
    return configureStore({
        reducer: (state: RootState = initial, action: UnknownAction): RootState => ({
            ...state,
            rowSet: rowSetReducer(state.rowSet, action),
            complectVariant: complectVariantReducer(state.complectVariant, action),
        }),
    });
};

/** Стор со загруженным списком вариантов (status ready). */
const makeReadyStore = (
    records: ComplectVariantRecordDto[] = [],
    options?: Parameters<typeof makeStore>[0],
) => {
    const store = makeStore(options);
    store.dispatch(complectVariantActions.loaded({ records, composition: null }));
    return store;
};

describe('автосоздание варианта и «Новый вариант»', () => {
    beforeEach(() => {
        for (const mock of Object.values(mocks)) {
            if (typeof mock === 'function') mock.mockReset();
        }
        mocks.smartEntityTypeId = 5;
        mocks.buildCurrentSnapshotV2.mockReturnValue(SNAPSHOT);
        mocks.createItem.mockImplementation(async (_type, _deal, title) => ({
            id: 41,
            title,
            stageId: 'DT5_1:NEW',
        }));
        mocks.saveRecord.mockImplementation(async (_snapshot, variantSmartId) =>
            makeRecord(variantSmartId),
        );
        mocks.listRecords.mockResolvedValue([makeRecord(41)]);
        mocks.listItems.mockResolvedValue([{ id: 41, title: 'Гарант-Офис', stageId: 'DT5_1:NEW' }]);
        mocks.getComposition.mockResolvedValue({
            ...DEFAULT_COMPLECT_COMPOSITION,
            openVariantSmartId: 41,
        });
        mocks.saveComposition.mockResolvedValue(undefined);
        mocks.writeProductRows.mockResolvedValue(undefined);
        mocks.restoreSnapshotRecord.mockImplementation(() => async () => undefined);
        mocks.saveSnapshot.mockImplementation(() => async () => true);
    });

    describe('ensureFirstVariant', () => {
        it('создаёт первый вариант один раз и делает его открытым', async () => {
            const store = makeReadyStore();

            const isOpened = await store.dispatch(ensureFirstVariant());

            expect(isOpened).toBe(true);
            expect(mocks.createItem).toHaveBeenCalledTimes(1);
            expect(mocks.createItem).toHaveBeenCalledWith(5, DEAL_ID, 'Гарант-Офис');
            expect(mocks.saveRecord).toHaveBeenCalledWith(SNAPSHOT, 41);
            expect(store.getState().complectVariant.openVariantSmartId).toBe(41);

            // повтор после создания: список уже непуст, ничего нового
            expect(await store.dispatch(ensureFirstVariant())).toBe(false);
            expect(mocks.createItem).toHaveBeenCalledTimes(1);
        });

        it('два вызова подряд (разные источники saveDone) создают один вариант', async () => {
            const store = makeReadyStore();

            await Promise.all([
                store.dispatch(ensureFirstVariant()),
                store.dispatch(ensureFirstVariant()),
            ]);

            expect(mocks.createItem).toHaveBeenCalledTimes(1);
        });

        it('без смарта вариантов не создаёт', async () => {
            mocks.smartEntityTypeId = null;
            const store = makeReadyStore();

            expect(await store.dispatch(ensureFirstVariant())).toBe(false);
            expect(mocks.createItem).not.toHaveBeenCalled();
        });

        it('без сделки не создаёт', async () => {
            const store = makeReadyStore([], { dealId: null });

            expect(await store.dispatch(ensureFirstVariant())).toBe(false);
            expect(mocks.createItem).not.toHaveBeenCalled();
        });

        it('без главной строки не создаёт', async () => {
            const store = makeReadyStore([], { withMain: false });

            expect(await store.dispatch(ensureFirstVariant())).toBe(false);
            expect(mocks.createItem).not.toHaveBeenCalled();
        });

        it('при непустом списке не создаёт', async () => {
            const store = makeReadyStore([makeRecord(11)]);

            expect(await store.dispatch(ensureFirstVariant())).toBe(false);
            expect(mocks.createItem).not.toHaveBeenCalled();
        });

        it('пока список вариантов не загружен, не создаёт', async () => {
            const store = makeStore();

            expect(await store.dispatch(ensureFirstVariant())).toBe(false);
            expect(mocks.createItem).not.toHaveBeenCalled();
        });

        it('сбой создания: ошибка в слайсе, слепок сделки не перезаписывается, цикла нет', async () => {
            mocks.createItem.mockRejectedValue(new Error('Битрикс недоступен'));
            const store = makeReadyStore();

            const isOpened = await store.dispatch(ensureFirstVariant());

            expect(isOpened).toBe(false);
            expect(mocks.createItem).toHaveBeenCalledTimes(1);
            expect(mocks.saveSnapshot).not.toHaveBeenCalled();
            expect(store.getState().complectVariant.error).toBe('Битрикс недоступен');
            expect(store.getState().complectVariant.isBusy).toBe(false);
            expect(store.getState().complectVariant.openVariantSmartId).toBeNull();
        });
    });

    describe('лёгкая цепочка автосоздания', () => {
        it('без перечитывания списка и повторного слепка: список остаётся ready, запись и элемент добавлены локально', async () => {
            const store = makeReadyStore();
            const statuses: string[] = [];
            store.subscribe(() => statuses.push(store.getState().complectVariant.status));

            await store.dispatch(ensureFirstVariant());

            const state = store.getState().complectVariant;
            expect(mocks.listRecords).not.toHaveBeenCalled();
            expect(mocks.listItems).not.toHaveBeenCalled();
            expect(mocks.saveSnapshot).not.toHaveBeenCalled();
            expect(statuses.every(status => status === 'ready')).toBe(true);
            expect(state.records.map(record => record.variantSmartId)).toEqual([41]);
            expect(state.items.map(item => item.id)).toEqual([41]);
            expect(state.openVariantSmartId).toBe(41);
            expect(state.composition?.openVariantSmartId).toBe(41);
            expect(mocks.saveComposition).toHaveBeenCalledTimes(1);
            expect(mocks.writeProductRows).toHaveBeenCalledTimes(1);
        });

        it('параллельный вызов получает тот же итог, а не false', async () => {
            const store = makeReadyStore();

            const [first, second] = await Promise.all([
                store.dispatch(ensureFirstVariant()),
                store.dispatch(ensureFirstVariant()),
            ]);

            expect(first).toBe(true);
            expect(second).toBe(true);
            expect(mocks.createItem).toHaveBeenCalledTimes(1);
        });

        it('сбой записи после создания элемента: повтор берёт тот же элемент, новых не плодит', async () => {
            mocks.saveRecord.mockRejectedValueOnce(new Error('сеть'));
            const store = makeReadyStore();

            expect(await store.dispatch(ensureFirstVariant())).toBe(false);
            expect(store.getState().complectVariant.orphanItem?.id).toBe(41);
            expect(store.getState().complectVariant.notice).toEqual({
                kind: 'error',
                text: 'Вариант не создан: сеть',
            });

            expect(await store.dispatch(ensureFirstVariant())).toBe(true);
            expect(await store.dispatch(ensureFirstVariant())).toBe(false);

            expect(mocks.createItem).toHaveBeenCalledTimes(1);
            expect(mocks.saveRecord).toHaveBeenCalledTimes(2);
            expect(mocks.saveRecord).toHaveBeenLastCalledWith(SNAPSHOT, 41);
            expect(store.getState().complectVariant.orphanItem).toBeNull();
        });

        it('элемент сделки без записи среди загруженных усыновляется: id и название, createItem не зовётся', async () => {
            const store = makeReadyStore();
            store.dispatch(
                complectVariantActions.itemsLoaded([
                    { id: 77, title: 'Старый элемент', stageId: 'DT5_1:NEW' },
                ]),
            );

            await store.dispatch(ensureFirstVariant());

            expect(mocks.createItem).not.toHaveBeenCalled();
            expect(mocks.saveRecord).toHaveBeenCalledWith(SNAPSHOT, 77);
            expect(store.getState().complectVariant.openVariantSmartId).toBe(77);
            expect(store.getState().complectVariant.items).toHaveLength(1);
        });

        it('элементы ещё не загружены — создаём как обычно', async () => {
            const store = makeReadyStore();

            await store.dispatch(ensureFirstVariant());

            expect(mocks.createItem).toHaveBeenCalledTimes(1);
        });

        it('сервисный режим «следующий период»: вариант не создаётся', async () => {
            const store = makeReadyStore();
            const state = store.getState();
            const serviceStore = configureStore({
                reducer: (current: RootState = {
                    ...state,
                    app: { ...state.app, department: 'service' },
                    serviceOffer: { mode: 'smart', smartId: 9 },
                } as unknown as RootState): RootState => current,
            });

            expect(await serviceStore.dispatch(ensureFirstVariant())).toBe(false);
            expect(mocks.createItem).not.toHaveBeenCalled();
        });
    });

    describe('указатель и признаки', () => {
        it('открытие существующего варианта снимает «новый вариант в работе»', () => {
            const store = makeReadyStore([makeRecord(11)]);
            store.dispatch(complectVariantActions.setNewVariantPending(true));

            store.dispatch(complectVariantActions.setOpenVariant(11));

            expect(store.getState().complectVariant.isNewVariantPending).toBe(false);
        });

        it('явное закрытие забывает подсказку «открывали в прошлый раз»', () => {
            const store = makeStore();
            store.dispatch(
                complectVariantActions.loaded({
                    records: [makeRecord(11)],
                    composition: { ...DEFAULT_COMPLECT_COMPOSITION, openVariantSmartId: 11 },
                }),
            );
            expect(store.getState().complectVariant.lastOpenVariantSmartId).toBe(11);
            store.dispatch(complectVariantActions.setOpenVariant(11));

            store.dispatch(complectVariantActions.setOpenVariant(null));

            expect(store.getState().complectVariant.lastOpenVariantSmartId).toBeNull();
        });

        it('автооткрытие согласует указатель и настройки сделки: участник КП и composition на одном варианте', () => {
            const store = makeReadyStore([makeRecord(11), makeRecord(22)]);

            store.dispatch(complectVariantActions.autoOpenVariant(22));

            const state = store.getState().complectVariant;
            expect(state.openVariantSmartId).toBe(22);
            expect(state.composition?.openVariantSmartId).toBe(22);
            expect(state.autoOpenedVariantSmartId).toBe(22);
            const offer = selectOfferComposition({ complectVariant: state });
            const [participant] = selectOfferVariantParticipants({ complectVariant: state } as RootState);
            expect(offer.openVariantSmartId).toBe(22);
            expect(participant?.variantSmartId).toBe(22);
        });

        it('явное действие снимает признак автооткрытия, автозакрытие чистит указатель и ставит тост', () => {
            const store = makeReadyStore([makeRecord(11)]);
            store.dispatch(complectVariantActions.autoOpenVariant(11));
            store.dispatch(complectVariantActions.autoCloseVariant('А'));

            const state = store.getState().complectVariant;
            expect(state.openVariantSmartId).toBeNull();
            expect(state.composition?.openVariantSmartId).toBeNull();
            expect(state.notice?.text).toBe('Вариант «А» закрыт: выберите вариант');

            store.dispatch(complectVariantActions.autoOpenVariant(11));
            store.dispatch(complectVariantActions.setOpenVariant(11));
            expect(store.getState().complectVariant.autoOpenedVariantSmartId).toBeNull();
        });
    });

    describe('название «Комплект · Поставка»', () => {
        it('берётся из главной строки и реального справочника поставок', () => {
            const catalog = emptyCatalog();
            const supply = {
                code: 'internet_1',
                name: 'Интернет 1',
                fullName: 'Интернет версия на 1 ОД',
                shortName: 'Интернет 1 ОД',
                type: 'internet',
                usersQuantity: 1,
                coefficient: 1,
            } as unknown as KSupply;
            catalog.supplies = { items: [supply], byCode: { internet_1: supply } } as Catalog['supplies'];
            const store = makeReadyStore([], { catalog });

            expect(buildAutoVariantTitle(store.getState())).toBe('Гарант-Офис · Интернет 1 ОД');
        });
    });

    describe('startNewVariant', () => {
        it('открытый вариант записывается, закрывается, сборка пуста, контекст остался', async () => {
            const store = makeReadyStore([makeRecord(11)]);
            store.dispatch(complectVariantActions.setOpenVariant(11));
            store.dispatch(
                rowSetActions.setContext({ regionCode: '77', withTax: true, serviceDepartment: true }),
            );

            const result = await store.dispatch(startNewVariant());

            expect(result).toEqual({ ok: true });
            expect(mocks.saveRecord).toHaveBeenCalledWith(SNAPSHOT, 11);
            const state = store.getState();
            expect(state.complectVariant.openVariantSmartId).toBeNull();
            expect(state.complectVariant.isNewVariantPending).toBe(true);
            expect(state.rowSet.general.rows).toEqual([]);
            expect(state.rowSet.alternative).toEqual([]);
            expect(state.rowSet.context).toEqual({
                regionCode: '77',
                withTax: true,
                serviceDepartment: true,
            });
            expect(mocks.saveComposition).toHaveBeenCalledWith(
                DOMAIN,
                DEAL_ID,
                expect.objectContaining({ openVariantSmartId: null }),
            );
            expect(state.complectVariant.isBusy).toBe(false);
        });

        it('сбой записи открытого варианта останавливает: сборка и указатель на месте, ошибка в слайсе', async () => {
            mocks.saveRecord.mockRejectedValue(new Error('сеть недоступна'));
            const store = makeReadyStore([makeRecord(11)]);
            store.dispatch(complectVariantActions.setOpenVariant(11));

            const result = await store.dispatch(startNewVariant());

            expect(result.ok).toBe(false);
            const state = store.getState();
            expect(state.complectVariant.openVariantSmartId).toBe(11);
            expect(state.complectVariant.isNewVariantPending).toBe(false);
            expect(state.rowSet.general.rows).toHaveLength(1);
            expect(state.complectVariant.error).toContain('Вариант не начат');
            expect(state.complectVariant.error).toContain('сеть недоступна');
            expect(state.complectVariant.isBusy).toBe(false);
        });

        it('без открытого варианта ничего не записывает, но сборку сбрасывает', async () => {
            const store = makeReadyStore([makeRecord(11)]);

            const result = await store.dispatch(startNewVariant());

            expect(result).toEqual({ ok: true });
            expect(mocks.saveRecord).not.toHaveBeenCalled();
            expect(store.getState().rowSet.general.rows).toEqual([]);
        });

        it('без сделки отказывает', async () => {
            const store = makeReadyStore([], { dealId: null });

            const result = await store.dispatch(startNewVariant());

            expect(result.ok).toBe(false);
            expect(store.getState().rowSet.general.rows).toHaveLength(1);
        });

        it('первое сохранение после сброса создаёт новый вариант и снимает признак', async () => {
            mocks.createItem.mockImplementation(async (_type, _deal, title) => ({
                id: 42,
                title,
                stageId: 'DT5_1:NEW',
            }));
            mocks.listRecords.mockResolvedValue([makeRecord(11), makeRecord(42)]);
            mocks.getComposition.mockResolvedValue({
                ...DEFAULT_COMPLECT_COMPOSITION,
                openVariantSmartId: 42,
            });
            const store = makeReadyStore([makeRecord(11)]);
            store.dispatch(complectVariantActions.setOpenVariant(11));
            await store.dispatch(startNewVariant());

            // пустая сборка: сохранять нечего
            expect(await store.dispatch(ensureFirstVariant())).toBe(false);
            expect(mocks.createItem).not.toHaveBeenCalled();

            // менеджер собрал главную строку, сохранение
            store.dispatch(
                rowSetActions.restore({ general: generalWithMain, alternative: [] }),
            );
            const isOpened = await store.dispatch(ensureFirstVariant());

            expect(isOpened).toBe(true);
            expect(mocks.createItem).toHaveBeenCalledTimes(1);
            expect(store.getState().complectVariant.openVariantSmartId).toBe(42);
            expect(store.getState().complectVariant.isNewVariantPending).toBe(false);

            // следующее сохранение: вариант открыт, нового не будет
            expect(await store.dispatch(ensureFirstVariant())).toBe(false);
            expect(mocks.createItem).toHaveBeenCalledTimes(1);
        });
    });
});
