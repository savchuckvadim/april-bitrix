import { Bitrix, BitrixBaseApi } from '@bitrix/index';
import { configureStore, type UnknownAction } from '@reduxjs/toolkit';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { APP_DEP } from '@/modules/app/model/AppSlice';
import type { RootState } from '@/modules/app/model/store';
import { rootStateWith } from '../../../document-payload/lib/__fixtures__/root-state';
import { compositionOf, garantRowOf, syncedGeneral } from '../../../document-payload/lib/__fixtures__/two-garant-set';
import type { Portal } from '../../../portal';
import type { InitSupplyRequest } from '../dto';
import { findSupplyRpa, generateSupplyReport } from '../SupplyReportThunk';
import { supplyReportActions, supplyReportReducer } from '../SupplyReportSlice';

/**
 * Открытая заявка RPA сделки: её повторный отчёт обновляет. Подменён только
 * вызов фрейма, сервисы `@workspace/bitrix` настоящие: пока тест подменял и их,
 * он не видел, что `rpaStage` в пакете не поднят.
 */
const mocks = vi.hoisted(() => ({
    callMethod: vi.fn<(method: string, params: Record<string, unknown>) => Promise<{ getData: () => unknown }>>(),
    generate: vi.fn(),
    initSupply: vi.fn<(request: InitSupplyRequest) => Promise<Record<string, unknown>>>(),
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

/** Стадии процесса, как их отдаёт портал: две последние финальные. */
const STAGES = [{ id: 41 }, { id: 51, isSuccess: true }, { id: 53, isFail: true }];
const STAGE_LIST = 'rpa.stage.listForType';
const ITEM_LIST = 'rpa.item.list';

type Answer = () => unknown;
const withResult =
    (result: unknown): Answer =>
    () => ({ result, time: {} });
const requests = (...ids: string[]) => withResult({ items: ids.map(id => ({ id })) });
/** Отказ, который SDK отдаёт ответом с ошибкой: данных в нём нет. */
const softRefusal: Answer = () => undefined;

/** Ответы портала по методам. */
const portalAnswers = (answers: Partial<Record<string, Answer>> = {}) => {
    const all: Partial<Record<string, Answer>> = {
        [STAGE_LIST]: withResult({ stages: STAGES }),
        [ITEM_LIST]: requests(),
        ...answers,
    };
    mocks.callMethod.mockImplementation(method => Promise.resolve({ getData: () => all[method]?.() }));
};

/** Менеджер открыл следующий период отдела сервиса */
const NEXT_PERIOD = { type: 'test/nextPeriod' };
const withNextPeriod = (state: RootState): RootState => ({
    ...state,
    app: { ...state.app, department: APP_DEP.SERVICE },
    serviceOffer: { ...state.serviceOffer, mode: 'smart', smartId: 1455 },
});

const makeStore = () => {
    const base = rootStateWith(general);
    const state: RootState = {
        ...base,
        portal: { ...base.portal, current: { ...base.portal.current!, rpas: RPAS } },
    };
    return configureStore({
        reducer: (current: RootState = state, action: UnknownAction): RootState => ({
            ...(action.type === NEXT_PERIOD.type ? withNextPeriod(current) : current),
            supplyReport: supplyReportReducer(current.supplyReport, action),
        }),
        middleware: getDefault => getDefault({ serializableCheck: false, immutableCheck: false }),
    });
};

const search = async () => {
    const store = makeStore();
    await store.dispatch(findSupplyRpa());
    const { rpaId, rpaSearch } = store.getState().supplyReport;
    return { rpaId, rpaSearch };
};
const methods = () => mocks.callMethod.mock.calls.map(([method]) => method);

beforeAll(async () => {
    vi.spyOn(BitrixBaseApi.prototype, 'init').mockImplementation(function (this: BitrixBaseApi) {
        Object.assign(this, { inFrame: true, bx: { callMethod: mocks.callMethod } });
        return Promise.resolve();
    });
    await Bitrix.start('gsr.bitrix24.ru', { ID: 1 } as Parameters<typeof Bitrix.start>[1]);
});

afterAll(() => {
    Bitrix.resetInstance();
});

beforeEach(() => {
    vi.resetAllMocks();
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    portalAnswers();
    mocks.generate.mockResolvedValue({ result: { link: 'https://file', file: 'file' } });
    mocks.initSupply.mockResolvedValue({ id_rpa: 2221 });
});

describe('открытая заявка сделки', () => {
    it('стадии и заявки читаются через фрейм, закрытые стадии в фильтре', async () => {
        portalAnswers({ [ITEM_LIST]: requests('2221') });

        expect(await search()).toEqual({ rpaId: 2221, rpaSearch: 'done' });

        expect(methods()).toEqual([STAGE_LIST, ITEM_LIST]);
        expect(mocks.callMethod.mock.calls[0]?.[1]).toEqual({ typeId: 9 });
        expect(mocks.callMethod.mock.calls[1]?.[1]).toMatchObject({
            typeId: 9,
            filter: { logic: 'and', 0: { '!=stageId': 51 }, 1: { '!=stageId': 53 } },
        });
    });

    it('открытых несколько: берётся последняя', async () => {
        portalAnswers({ [ITEM_LIST]: requests('2217', '2221') });

        expect(await search()).toEqual({ rpaId: 2221, rpaSearch: 'done' });
    });

    it('открытых нет: поиск закончен, номера нет', async () => {
        expect(await search()).toEqual({ rpaId: null, rpaSearch: 'done' });
    });

    it('стадии не пришли: закрытую заявку не отличить, заявки не читаются', async () => {
        portalAnswers({ [STAGE_LIST]: softRefusal, [ITEM_LIST]: requests('2217') });

        expect(await search()).toEqual({ rpaId: null, rpaSearch: 'failed' });
        expect(methods()).toEqual([STAGE_LIST]);
    });

    it.each<[string, () => void]>([
        ['ответом без данных', () => portalAnswers({ [ITEM_LIST]: softRefusal })],
        ['ошибкой', () => mocks.callMethod.mockRejectedValue(new Error('ACCESS_DENIED'))],
    ])('Битрикс отказал %s: экран об этом знает', async (_label, refuse) => {
        refuse();

        expect(await search()).toEqual({ rpaId: null, rpaSearch: 'failed' });
    });

    describe('ответ опоздал', () => {
        /** Пока Битрикс думает над списком заявок, происходит `meanwhile` */
        const searchLate = async (meanwhile: UnknownAction, answer: Answer) => {
            let reply: (value: { getData: () => unknown }) => void = () => undefined;
            mocks.callMethod.mockImplementation(method =>
                method === ITEM_LIST
                    ? new Promise(resolve => (reply = resolve))
                    : Promise.resolve({ getData: withResult({ stages: STAGES }) }),
            );
            const store = makeStore();
            const searching = store.dispatch(findSupplyRpa());
            await vi.waitFor(() => expect(methods()).toContain(ITEM_LIST));
            store.dispatch(meanwhile);
            reply({ getData: answer });
            await searching;
            const { rpaId, rpaSearch } = store.getState().supplyReport;
            return { rpaId, rpaSearch };
        };

        it.each<[string, Answer]>([
            ['«открытых нет»', requests()],
            ['отказ', softRefusal],
        ])('заявку уже создал отчёт, пришло %s: её номер остаётся', async (_label, answer) => {
            expect(await searchLate(supplyReportActions.setRpaId(2221), answer)).toEqual({
                rpaId: 2221,
                rpaSearch: 'done',
            });
        });

        it.each<[string, Answer]>([
            ['номер', requests('2217')],
            ['отказ', softRefusal],
        ])('открыт другой период, пришёл %s прежнего: ему он не достаётся', async (_label, answer) => {
            expect(await searchLate(NEXT_PERIOD, answer)).toEqual({ rpaId: null, rpaSearch: 'pending' });
        });
    });
});

describe('«Сформировать отчёт» с заявкой', () => {
    const run = async (rpaId: number | null = null) => {
        const store = makeStore();
        store.dispatch(supplyReportActions.setNeedProcess(true));
        if (rpaId !== null) store.dispatch(supplyReportActions.setRpaId(rpaId));
        await store.dispatch(generateSupplyReport());
        return store.getState().supplyReport;
    };

    it('номер известен: уходит он', async () => {
        await run(2221);

        expect(mocks.initSupply.mock.lastCall?.[0].rpa_id).toBe(2221);
    });

    it('номера нет: отправка Битрикс не ждёт, открытую заявку ищет init-supply, его номер остаётся', async () => {
        const report = await run();

        expect(mocks.initSupply.mock.lastCall?.[0].rpa_id).toBeNull();
        expect(methods()).not.toContain(ITEM_LIST);
        expect(report.rpaId).toBe(2221);
    });

    it('init-supply открытую заявку не проверил: причина среди предупреждений', async () => {
        const openRequestWarning = 'Не проверено, есть ли у сделки открытая заявка';
        mocks.initSupply.mockResolvedValue({ id_rpa: 2222, openRequestWarning, diskWarning: 'Диск принял не всё' });

        const report = await run();

        expect(report.generate.warnings).toEqual([openRequestWarning, 'Диск принял не всё']);
    });
});
