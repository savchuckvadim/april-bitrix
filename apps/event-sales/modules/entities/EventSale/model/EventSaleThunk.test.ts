import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * Сделки презентаций и записи проведённых презентаций — ОДНОЙ пачкой
 * через общую очередь (21.12.2026): предвыбор источника продажи не стоит
 * лишнего HTTP. Упала команда истории — предвыбора нет, сделки на месте.
 */
const h = vi.hoisted(() => ({
    commands: [] as { kind: string; cmd: string; params: unknown[] }[],
    raw: {} as unknown,
    fail: false,
    batches: 0,
}));

vi.mock('@workspace/bitrix', async () => ({
    ...(await vi.importActual<object>(
        '@workspace/bitrix/src/core/lib/batch-result.util',
    )),
    ...(await vi.importActual<object>(
        '@workspace/bitrix/src/domain/list-item/lib/list-item-page.util',
    )),
}));

vi.mock('@/modules/app/lib/utills/bitrix-batch-queue', () => ({
    runExclusiveBatch: async (fill: (bitrix: unknown) => number) => {
        h.batches += 1;
        const record =
            (kind: string) =>
            (cmd: string, ...params: unknown[]) =>
                h.commands.push({ kind, cmd, params });
        fill({
            batch: {
                deal: { getList: record('crm.deal.list') },
                listItem: { get: record('lists.element.get') },
            },
        });
        if (h.fail) throw new Error('network');
        return h.raw;
    },
}));

import type { AppDispatch, AppGetState } from '@/modules/app/model/store';
import { eventSaleActions, eventSaleReducer } from './EventSaleSlice';
import { fetchPresentationDeals } from './EventSaleThunk';

const historyList = {
    group: 'sales',
    type: 'history',
    bitrixId: '42',
    bitrixfields: [
        { code: 'sales_history_crm', bitrixCamelId: 'PROPERTY_104', items: [] },
        { code: 'sales_history_tags', bitrixCamelId: 'PROPERTY_108', items: [] },
        {
            code: 'sales_history_event_type',
            bitrixCamelId: 'PROPERTY_105',
            items: [{ code: 'presentation', bitrixId: 13 }],
        },
        {
            code: 'sales_history_event_action',
            bitrixCamelId: 'PROPERTY_106',
            items: [{ code: 'done', bitrixId: 21 }],
        },
    ],
};

const makeState = (over: { fetched?: boolean; records?: string } = {}) => ({
    app: { bitrix: { company: { ID: '700' }, deal: { ID: '50' } } },
    portal: {
        portal: {
            bitrixDeal: {
                categories: [{ code: 'sales_presentation', bitrixId: '9' }],
            },
            bitrixLists: [historyList],
        },
    },
    eventSale: {
        isPresFetching: false,
        presDeals: { isItemsFetched: over.fetched ?? false, items: [] },
        presRecords: { items: [], status: over.records ?? 'idle' },
    },
});

const run = async (
    state: ReturnType<typeof makeState>,
    withPresentationTags = true,
) => {
    const actions: { type: string; payload?: unknown }[] = [];
    const dispatch = ((action: { type: string; payload?: unknown }) => {
        actions.push(action);
        return action;
    }) as unknown as AppDispatch;
    await fetchPresentationDeals({ withPresentationTags })(
        dispatch,
        (() => state) as unknown as AppGetState,
    );
    return actions;
};

const recordsOf = (actions: { type: string; payload?: unknown }[]) =>
    actions
        .filter(action => action.type === eventSaleActions.setPresRecords.type)
        .map(action => action.payload)
        .at(-1);

beforeEach(() => {
    h.commands = [];
    h.raw = {};
    h.fail = false;
    h.batches = 0;
});

describe('fetchPresentationDeals — одна пачка', () => {
    it('сделки презентаций и записи «состоялся» — две команды в одной пачке', async () => {
        h.raw = {
            result: {
                sale_pres_deals: [{ ID: '77', TITLE: 'Презентация' }],
                sale_pres_records: [
                    {
                        ID: '9',
                        PROPERTY_104: { '1': 'CO_700', '2': 'D_77' },
                        PROPERTY_108: { '3': 'law_forum' },
                    },
                ],
            },
        };
        const actions = await run(makeState());

        expect(h.batches).toBe(1);
        expect(h.commands.map(command => command.kind)).toEqual([
            'crm.deal.list',
            'lists.element.get',
        ]);
        expect(h.commands[1]?.params[0]).toMatchObject({
            IBLOCK_ID: '42',
            filter: {
                '=PROPERTY_104': 'CO_700',
                '=PROPERTY_105': 13,
                '=PROPERTY_106': 21,
            },
        });
        expect(
            actions.find(
                action => action.type === eventSaleActions.setPortalSale.type,
            )?.payload,
        ).toEqual({ presDeals: [{ ID: '77', TITLE: 'Презентация' }] });
        expect(recordsOf(actions)).toEqual({
            items: [{ id: 9, bindings: ['CO_700', 'D_77'], tags: ['law_forum'] }],
            status: 'ready',
        });
    });

    it('команда истории упала — предвыбора нет, сделки на месте', async () => {
        h.raw = { result: { sale_pres_deals: [{ ID: '77' }] } };
        const actions = await run(makeState());

        expect(recordsOf(actions)).toEqual({ items: [], status: 'error' });
        expect(
            actions.some(
                action => action.type === eventSaleActions.setPortalSale.type,
            ),
        ).toBe(true);
    });

    it('пачка упала целиком — без падения, предвыбора нет', async () => {
        h.fail = true;
        const actions = await run(makeState());
        expect(recordsOf(actions)).toEqual({ items: [], status: 'error' });
    });

    it('источников с двумя ролями нет — только сделки, без команды истории', async () => {
        h.raw = { result: { sale_pres_deals: [] } };
        await run(makeState(), false);
        expect(h.commands.map(command => command.kind)).toEqual([
            'crm.deal.list',
        ]);
    });

    it('сделки уже загружены — дочитывается только история', async () => {
        h.raw = { result: { sale_pres_records: [] } };
        await run(makeState({ fetched: true }));
        expect(h.commands.map(command => command.kind)).toEqual([
            'lists.element.get',
        ]);
    });

    it('всё уже прочитано — запроса нет', async () => {
        await run(makeState({ fetched: true, records: 'ready' }));
        expect(h.batches).toBe(0);
    });
});

describe('предвыбор не залипает после сбоя', () => {
    it('чтение упало — при следующем открытии продажи история читается снова', async () => {
        h.raw = { result: { sale_pres_records: [] } };
        const actions = await run(makeState({ fetched: true, records: 'error' }));
        expect(h.commands.map(command => command.kind)).toEqual([
            'lists.element.get',
        ]);
        expect(recordsOf(actions)).toEqual({ items: [], status: 'ready' });
    });

    it('⟳ сбрасывает прочитанное: сделки и записи читаются заново, выбор сделки остаётся', () => {
        const loaded = eventSaleReducer(
            eventSaleReducer(
                undefined,
                eventSaleActions.setPortalSale({
                    presDeals: [{ ID: 77, TITLE: 'Презентация' }],
                }),
            ),
            eventSaleActions.setPresRecords({
                items: [{ id: 9, bindings: ['CO_700'], tags: ['law_forum'] }],
                status: 'ready',
            }),
        );
        const picked = eventSaleReducer(
            loaded,
            eventSaleActions.setCurrentPresItem({ dealId: 77, type: 'current' }),
        );
        const reset = eventSaleReducer(
            picked,
            eventSaleActions.resetPresentationReads(),
        );
        expect(reset.presDeals.isItemsFetched).toBe(false);
        expect(reset.presRecords).toEqual({ items: [], status: 'idle' });
        expect(reset.presDeals.current?.ID).toBe(77);
    });
});
