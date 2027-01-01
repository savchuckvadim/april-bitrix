import { configureStore, type UnknownAction } from '@reduxjs/toolkit';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { RootState } from '@/modules/app/model/store';
import { rootStateWith } from '../../../document-payload/lib/__fixtures__/root-state';
import { compositionOf, garantRowOf, syncedGeneral } from '../../../document-payload/lib/__fixtures__/two-garant-set';
import type { Portal } from '../../../portal';
import type { InitSupplyRequest } from '../dto';
import { findSupplyRpa, generateSupplyReport } from '../SupplyReportThunk';
import { supplyReportActions, supplyReportReducer } from '../SupplyReportSlice';

/**
 * Открытая заявка RPA сделки: её повторный отчёт обновляет. Ответы Битрикса — в
 * той форме, в какой их отдаёт обёртка: стадии уже списком, заявки внутри `result`.
 */
const mocks = vi.hoisted(() => ({
    stages: vi.fn<() => Promise<unknown[]>>(),
    items: vi.fn<(query: { typeId: number; filter: Record<string, unknown> }) => Promise<unknown>>(),
    generate: vi.fn(),
    initSupply: vi.fn<(request: InitSupplyRequest) => Promise<{ id_rpa: number }>>(),
}));

vi.mock('@bitrix/bitrix', () => ({
    Bitrix: {
        getService: () => ({ rpaStage: { listForType: mocks.stages }, rpaItem: { list: mocks.items } }),
    },
}));
vi.mock('../../lib/api/supply-report-helper', () => ({
    SupplyReportHelper: class {
        generate = mocks.generate;
        initSupply = mocks.initSupply;
    },
}));
vi.mock('@/modules/entities/snapshot', async importOriginal => ({
    ...(await importOriginal<typeof import('@/modules/entities/snapshot')>()),
    saveSnapshot: () => () => Promise.resolve(true),
}));

const general = syncedGeneral([garantRowOf('general_main', 'main', 'buh', compositionOf('buh'))]);
const RPAS = [
    { code: 'supply', bitrixId: 9, bitrixfields: [{ code: 'rpa_crm_base_deal', bitrixId: 'UF_RPA_9_DEAL' }] },
] as unknown as Portal['rpas'];

const makeStore = () => {
    const base = rootStateWith(general);
    const state: RootState = {
        ...base,
        portal: { ...base.portal, current: { ...base.portal.current!, rpas: RPAS } },
    };
    return configureStore({
        reducer: (current: RootState = state, action: UnknownAction): RootState => ({
            ...current,
            supplyReport: supplyReportReducer(current.supplyReport, action),
        }),
        middleware: getDefault => getDefault({ serializableCheck: false, immutableCheck: false }),
    });
};
const answer = (...ids: string[]) => ({ result: { items: ids.map(id => ({ id })) }, time: {} });
const sentRpaId = () => mocks.initSupply.mock.lastCall?.[0].rpa_id;

beforeEach(() => {
    vi.resetAllMocks();
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    mocks.stages.mockResolvedValue([{ id: 51, isSuccess: true }]);
    mocks.items.mockResolvedValue(answer());
    mocks.generate.mockResolvedValue({ result: { link: 'https://file', file: 'file' } });
    mocks.initSupply.mockResolvedValue({ id_rpa: 2219 });
});

describe('открытая заявка сделки', () => {
    it('ответ Битрикса лежит в result: заявка найдена', async () => {
        mocks.items.mockResolvedValue(answer('2219'));
        const store = makeStore();

        await store.dispatch(findSupplyRpa());

        expect(store.getState().supplyReport.rpaId).toBe(2219);
        expect(mocks.items.mock.lastCall?.[0]).toMatchObject({ typeId: 9, filter: { logic: 'and', 0: { '!=stageId': 51 } } });
    });

    it('открытых несколько: берётся последняя', async () => {
        mocks.items.mockResolvedValue(answer('2217', '2219'));
        const store = makeStore();

        await store.dispatch(findSupplyRpa());

        expect(store.getState().supplyReport.rpaId).toBe(2219);
    });

    it('ответ пришёл после создания заявки отчётом: её номер остаётся', async () => {
        let reply: (value: unknown) => void = () => undefined;
        mocks.items.mockReturnValue(new Promise(resolve => (reply = resolve)));
        const store = makeStore();

        const search = store.dispatch(findSupplyRpa());
        await vi.waitFor(() => expect(mocks.items).toHaveBeenCalled());
        store.dispatch(supplyReportActions.setRpaId(2219));
        reply(answer());
        await search;

        expect(store.getState().supplyReport.rpaId).toBe(2219);
    });

    it('открытых нет: номера нет', async () => {
        const store = makeStore();

        await store.dispatch(findSupplyRpa());

        expect(store.getState().supplyReport.rpaId).toBeNull();
    });
});

describe('«Сформировать отчёт» с заявкой', () => {
    afterEach(() => {
        vi.useRealTimers();
    });

    const run = async (rpaId: number | null = null) => {
        const store = makeStore();
        store.dispatch(supplyReportActions.setNeedProcess(true));
        if (rpaId !== null) store.dispatch(supplyReportActions.setRpaId(rpaId));
        await store.dispatch(generateSupplyReport());
    };

    it('нажали раньше, чем закончился поиск: заявка ищется перед отправкой и обновляется', async () => {
        mocks.items.mockResolvedValue(answer('2219'));
        await run();
        expect(sentRpaId()).toBe(2219);
    });

    it('номер уже известен: второго поиска нет', async () => {
        await run(2219);
        expect(mocks.items).not.toHaveBeenCalled();
        expect(sentRpaId()).toBe(2219);
    });

    it('поиск завис: отчёт ждёт его 8 секунд и уходит дальше', async () => {
        vi.useFakeTimers();
        mocks.items.mockReturnValue(new Promise(() => undefined));
        const done = run();
        await vi.advanceTimersByTimeAsync(7900);
        expect(mocks.initSupply).not.toHaveBeenCalled();
        await vi.advanceTimersByTimeAsync(200);
        await done;
        expect(mocks.initSupply).toHaveBeenCalledTimes(1);
    });

    it('открытой заявки нет: создаётся новая', async () => {
        await run();
        expect(mocks.initSupply).toHaveBeenCalledTimes(1);
        expect(sentRpaId()).toBeNull();
    });
});
