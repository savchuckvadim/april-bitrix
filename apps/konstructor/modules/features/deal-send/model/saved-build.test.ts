import { configureStore, type UnknownAction } from '@reduxjs/toolkit';
import type { DealSendResponseDto, DealSendStatusResponseDto } from '@workspace/nest-konstructor-api';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { APP_DEP, appActions } from '@/modules/app/model/AppSlice';
import type { AppThunk, RootState } from '@/modules/app/model/store';
import {
    COMPLECT_VARIANT_STAGE,
    complectVariantActions,
    complectVariantReducer,
} from '@/modules/entities/complect-variant';
import { COMPLECT_MODE } from '@/modules/entities/complect-variant/model/dto';
import { recordOf, snapshotRowsOf } from '@/modules/entities/offer-document/lib/__fixtures__/variant-records';
import {
    oneGarantGeneral,
    rootStateWithVariants,
    twoGarantGeneral,
} from '@/modules/entities/offer-document/lib/__fixtures__/variants-state';
import { serviceOfferActions, serviceOfferReducer } from '@/modules/entities/service-offer';
import type { DealSendRequest } from '../lib/build-deal-send.util';
import { dealSendActions, dealSendReducer } from './DealSendSlice';
import { saveDealIfChanged, sendDeal } from './deal-send-thunk';
import { isDealSaveNeeded, SAVE_RULE_SLICES, selectIsDealUpToDate, takeSavedBuild } from './saved-build';

/** Переход к документам сохраняет сделку, только если сборка менялась. */
const mocks = vi.hoisted(() => ({
    send: vi.fn<(request: DealSendRequest) => Promise<DealSendResponseDto>>(),
    status: vi.fn<(id: string) => Promise<DealSendStatusResponseDto>>(),
    saveSnapshot: vi.fn<() => AppThunk<Promise<boolean>>>(),
}));

vi.mock('../lib/api/deal-send-helper', () => ({
    DealSendHelper: class {
        send = mocks.send;
        status = mocks.status;
    },
}));
vi.mock('@/modules/entities/snapshot', async importOriginal => ({
    ...(await importOriginal<typeof import('@/modules/entities/snapshot')>()),
    saveSnapshot: mocks.saveSnapshot,
}));

const OPEN_ID = 201;

/** Запись открытого варианта: та же сборка, что на экране. */
const openRows = (): string => snapshotRowsOf(oneGarantGeneral());

/** Смарт «Варианты комплекта» на портале: с ним сборка без варианта ждёт сохранения. */
const withVariantSmart = (state: RootState): RootState => {
    const smarts = [{ type: 'complect_variant', entityTypeId: 177 }];
    const current = { ...state.portal.current, smarts } as unknown as RootState['portal']['current'];
    return { ...state, portal: { ...state.portal, current } };
};

const baseState = (openVariantSmartId: number | null = OPEN_ID): RootState =>
    withVariantSmart(
        rootStateWithVariants(
            openVariantSmartId === null ? [] : [recordOf(1, OPEN_ID, 'buh', openRows())],
            [{ id: OPEN_ID, title: 'Бухгалтеру', stageId: 'DT1:NEW' }],
            undefined,
            { mode: COMPLECT_MODE.compare, openVariantSmartId },
        ),
    );

const withSaved = (state: RootState): RootState => ({
    ...state,
    dealSend: { ...state.dealSend, saved: takeSavedBuild(state) },
});

const makeStore = (state: RootState) =>
    configureStore({
        reducer: (current: RootState = state, action: UnknownAction): RootState => ({
            ...current,
            dealSend: dealSendReducer(current.dealSend, action),
        }),
    });

describe('нужно ли сохранять сделку при переходе к документам', () => {
    it('что лежит в сделке, неизвестно: сохранять', () => {
        expect(isDealSaveNeeded(baseState())).toBe(true);
    });

    it('сборка не менялась: сохранять нечего', () => {
        expect(isDealSaveNeeded(withSaved(baseState()))).toBe(false);
    });

    it('у сделки ещё нет варианта: сохранять, его заводит сохранение', () => {
        expect(isDealSaveNeeded(withSaved(baseState(null)))).toBe(true);
    });

    it('поменялись строки: сохранять', () => {
        const state = withSaved(baseState());
        expect(isDealSaveNeeded({ ...state, rowSet: { ...state.rowSet, general: twoGarantGeneral() } })).toBe(true);
    });

    it('поменялся регион: сохранять', () => {
        const state = withSaved(baseState());
        const context = { ...state.rowSet.context, regionCode: 'другой' };
        expect(isDealSaveNeeded({ ...state, rowSet: { ...state.rowSet, context } })).toBe(true);
    });

    it('прошлое сохранение упало: повторять, даже если сборка та же', () => {
        const state = withSaved(baseState());
        let dealSend = dealSendReducer(state.dealSend, dealSendActions.failed('Network Error'));
        dealSend = dealSendReducer(dealSend, dealSendActions.failureDismissed());
        expect(isDealSaveNeeded({ ...state, dealSend })).toBe(true);
    });

    it('приложение обновили: что в сделке, снова неизвестно', () => {
        const state = withSaved(baseState());
        const dealSend = dealSendReducer(state.dealSend, appActions.reload());
        expect(isDealSaveNeeded({ ...state, dealSend })).toBe(true);
    });

    it('изменился черновик отчёта о поставке: сохранять', () => {
        const state = withSaved(baseState());
        const draft = { ...state.supplyReport.draft, any: 'x' } as RootState['supplyReport']['draft'];
        expect(isDealSaveNeeded({ ...state, supplyReport: { ...state.supplyReport, draft } })).toBe(true);
    });

    it('выбрали другого поставщика: сохранять', () => {
        const state = withSaved(baseState());
        const current = { ...state.documentProvider.current!, id: '999', name: 'Другой' };
        expect(isDealSaveNeeded({ ...state, documentProvider: { ...state.documentProvider, current } })).toBe(true);
    });

    it('сменили шаблон КП: он лежит в слепке сделки, сохранять', () => {
        const state = withSaved(baseState());
        expect(isDealSaveNeeded({ ...state, snapshot: { ...state.snapshot, templateId: 77 } })).toBe(true);
    });

    it('запись открытого варианта отстала от сборки: сохранять', () => {
        const state = withSaved(baseState());
        const records = [recordOf(1, OPEN_ID, 'ur')];
        expect(isDealSaveNeeded({ ...state, complectVariant: { ...state.complectVariant, records } })).toBe(true);
    });

    it('«следующий период» вариантов не заводит: без правок сохранять нечего', () => {
        const state = baseState(null);
        const serviceOffer = { ...state.serviceOffer, mode: 'smart' as const };
        const app = { ...state.app, department: APP_DEP.SERVICE };
        expect(isDealSaveNeeded(withSaved({ ...state, app, serviceOffer }))).toBe(false);
    });
});

describe('сохранение следующего периода отдела сервиса', () => {
    /** Открыт следующий период, вариант сделки продолжается в нём; запись варианта — действующий комплект. */
    const nextPeriodState = (runningRows = openRows()): RootState => {
        const state = baseState();
        const opened = serviceOfferActions.periodOpened({
            mode: 'smart',
            smartId: 77,
            fields: [],
            values: {},
            hasSnapshot: true,
        });
        const records = [recordOf(1, OPEN_ID, 'buh', runningRows)];
        return {
            ...state,
            app: { ...state.app, department: APP_DEP.SERVICE },
            serviceOffer: serviceOfferReducer(state.serviceOffer, opened),
            complectVariant: complectVariantReducer({ ...state.complectVariant, records }, opened),
        };
    };
    const withVariants = (state: RootState, action: UnknownAction): RootState => ({
        ...state,
        complectVariant: complectVariantReducer(state.complectVariant, action),
    });
    const keepBuild = (state: RootState, complectCode: string): RootState => {
        const snapshot = JSON.parse(recordOf(1, OPEN_ID, complectCode).rows!);
        return withVariants(
            state,
            complectVariantActions.keepPeriodBuild({ variantSmartId: OPEN_ID, snapshot, productRows: [] }),
        );
    };

    it('сравнение идёт с набором периода: действующий комплект может быть другим', () => {
        const saved = withSaved(nextPeriodState(recordOf(1, OPEN_ID, 'ur').rows!));

        expect(isDealSaveNeeded(keepBuild(saved, 'ur'))).toBe(true);
        expect(isDealSaveNeeded(keepBuild(saved, 'buh'))).toBe(false);
    });

    it('стадии и режим периода записывает само действие: сохранять после него нечего', () => {
        const saved = withSaved(nextPeriodState());
        const decided = { variantSmartId: OPEN_ID, stage: COMPLECT_VARIANT_STAGE.draft };

        expect(isDealSaveNeeded(withVariants(saved, complectVariantActions.setPeriodStage(decided)))).toBe(false);
    });

    it('«Новый вариант» ещё не сохранён: сохранять, его заводит сохранение', () => {
        const closed = withVariants(nextPeriodState(), complectVariantActions.setOpenVariant(null));
        const started = withVariants(closed, complectVariantActions.setNewVariantPending(true));

        expect(isDealSaveNeeded(withSaved(closed))).toBe(false);
        expect(isDealSaveNeeded(withSaved(started))).toBe(true);
    });
});

describe('галочка на «Сохранить сделку»', () => {
    /** Отправка прошла, запись дошла до сделки: сохранённая сборка равна текущей. */
    const sentState = (): RootState => {
        const state = withSaved(baseState());
        return { ...state, dealSend: dealSendReducer(state.dealSend, dealSendActions.done({ dealId: 1, created: false, warnings: [], sent: null })) };
    };

    it('сделка сохранена, сборка та же: горит', () => {
        expect(selectIsDealUpToDate(sentState())).toBe(true);
    });

    it('отправки ещё не было: не горит', () => {
        expect(selectIsDealUpToDate(baseState())).toBe(false);
        expect(selectIsDealUpToDate(withSaved(baseState()))).toBe(false);
    });

    it.each<[string, (state: RootState) => RootState]>([
        ['строки набора', state => ({ ...state, rowSet: { ...state.rowSet, general: twoGarantGeneral() } })],
        [
            'цену строки',
            state => {
                const [main, ...rest] = state.rowSet.general.rows;
                const price = { ...main!.price, current: main!.price.current - 100, sum: main!.price.sum - 100 };
                const general = { ...state.rowSet.general, rows: [{ ...main!, price }, ...rest] };
                return { ...state, rowSet: { ...state.rowSet, general } };
            },
        ],
        [
            'наполнение',
            state => {
                const [main, ...rest] = state.rowSet.general.rows;
                const composition = { ...main!.composition!, star: !main!.composition!.star };
                const general = { ...state.rowSet.general, rows: [{ ...main!, composition }, ...rest] };
                return { ...state, rowSet: { ...state.rowSet, general } };
            },
        ],
        ['регион', state => ({ ...state, rowSet: { ...state.rowSet, context: { ...state.rowSet.context, regionCode: 'другой' } } })],
        [
            'поставщика',
            state => {
                const current = { ...state.documentProvider.current!, id: '999', name: 'Другой' };
                return { ...state, documentProvider: { ...state.documentProvider, current } };
            },
        ],
        ['шаблон КП', state => ({ ...state, snapshot: { ...state.snapshot, templateId: 77 } })],
        [
            'черновик отчёта о поставке',
            state => {
                const draft = { ...state.supplyReport.draft, any: 'x' } as RootState['supplyReport']['draft'];
                return { ...state, supplyReport: { ...state.supplyReport, draft } };
            },
        ],
        [
            'запись открытого варианта',
            state => ({ ...state, complectVariant: { ...state.complectVariant, records: [recordOf(1, OPEN_ID, 'ur')] } }),
        ],
    ])('после сохранения поменяли %s: гаснет', (_title, change) => {
        const state = sentState();
        expect(selectIsDealUpToDate(state)).toBe(true);
        expect(selectIsDealUpToDate(change(state))).toBe(false);
    });

    it('сборку вернули к сохранённой: горит снова', () => {
        const state = sentState();
        const changed = { ...state, rowSet: { ...state.rowSet, general: twoGarantGeneral() } };
        expect(selectIsDealUpToDate(changed)).toBe(false);
        // те же строки новым объектом: сравнение идёт по содержимому
        const general = { ...state.rowSet.general, rows: state.rowSet.general.rows.map(row => ({ ...row })) };
        expect(selectIsDealUpToDate({ ...state, rowSet: { ...state.rowSet, general } })).toBe(true);
    });

    it('идёт новая отправка или она упала: не горит', () => {
        const state = sentState();
        const sending = dealSendReducer(state.dealSend, dealSendActions.started({ requestKey: null }));
        expect(selectIsDealUpToDate({ ...state, dealSend: sending })).toBe(false);
        const failed = dealSendReducer(sending, dealSendActions.failed('Network Error'));
        expect(selectIsDealUpToDate({ ...state, dealSend: failed })).toBe(false);
    });

    it('запись в сделку не подтвердилась: не горит', () => {
        const state = sentState();
        const dealSend = dealSendReducer(state.dealSend, dealSendActions.saved(null));
        expect(selectIsDealUpToDate({ ...state, dealSend })).toBe(false);
    });

    it('приложение обновили: что в сделке, неизвестно, не горит', () => {
        const state = sentState();
        const dealSend = dealSendReducer(state.dealSend, appActions.reload());
        expect(selectIsDealUpToDate({ ...state, dealSend })).toBe(false);
    });

    it('слепок сравнивается заново, только когда сменился срез сборки', () => {
        const state = sentState();
        expect(selectIsDealUpToDate(state)).toBe(true);
        const warnings = [{ code: 'x', title: 'x', text: 'x' }] as unknown as RootState['dealSend']['warnings'];
        const unrelated = { ...state, dealSend: { ...state.dealSend, warnings }, library: { ...state.library } };
        const sameBuild = { ...state, rowSet: { ...state.rowSet } };
        const stringify = vi.spyOn(JSON, 'stringify');
        try {
            // то же состояние и посторонние срезы: ответ берётся из памяти
            expect(selectIsDealUpToDate(state)).toBe(true);
            expect(selectIsDealUpToDate(unrelated)).toBe(true);
            expect(stringify).not.toHaveBeenCalled();
            // срез сборки пришёл новым объектом: сравнение идёт заново
            expect(selectIsDealUpToDate(sameBuild)).toBe(true);
            expect(stringify).toHaveBeenCalled();
        } finally {
            stringify.mockRestore();
        }
    });

    it('правило читает только срезы из списка: память ответа не пропустит правку', () => {
        /** Состояние, которое записывает, внутрь каких срезов стора заглянули. */
        const trackReads = (state: RootState) => {
            const read = new Set<string>();
            const tracked = Object.fromEntries(
                Object.entries(state).map(([slice, value]) => [
                    slice,
                    new Proxy(value, {
                        get: (target, key, receiver) => {
                            read.add(slice);
                            return Reflect.get(target, key, receiver);
                        },
                    }),
                ]),
            ) as RootState;
            return { tracked, read };
        };
        const known: readonly string[] = [...SAVE_RULE_SLICES, 'dealSend'];
        const saved = sentState();
        // варианты продаются вместе: в сравнение идут строки всех участников
        const joint = withSaved({
            ...saved,
            complectVariant: {
                ...saved.complectVariant,
                composition: { ...saved.complectVariant.composition!, mode: COMPLECT_MODE.single_contract },
            },
        });
        // «следующий период» сервисного отдела
        const service = withSaved({
            ...saved,
            app: { ...saved.app, department: APP_DEP.SERVICE },
            serviceOffer: { ...saved.serviceOffer, mode: 'smart' as const },
        });

        for (const state of [saved, joint, service]) {
            const { tracked, read } = trackReads(state);
            expect(isDealSaveNeeded(tracked)).toBe(false);
            expect([...read].filter(slice => !known.includes(slice))).toEqual([]);
            // сравнение дошло до слепка, список проверен на полном проходе правила
            expect([...read]).toEqual(expect.arrayContaining(['rowSet', 'snapshot', 'complectVariant', 'app']));
        }
    });

    it('пока сделка не сохранена, слепок не собирается вовсе', () => {
        const state = baseState();
        const changed = { ...state, rowSet: { ...state.rowSet, general: twoGarantGeneral() } };
        const stringify = vi.spyOn(JSON, 'stringify');
        try {
            expect(selectIsDealUpToDate(state)).toBe(false);
            expect(selectIsDealUpToDate(changed)).toBe(false);
            expect(stringify).not.toHaveBeenCalled();
        } finally {
            stringify.mockRestore();
        }
    });
});

describe('переход к документам', () => {
    beforeEach(() => {
        for (const mock of Object.values(mocks)) mock.mockReset();
        mocks.send.mockResolvedValue({ dealId: 129487, created: false, skipped: [] });
        mocks.saveSnapshot.mockImplementation(() => async () => true);
    });

    it('«Сохранить сделку» зажигает галочку, новая отправка с тем же итогом её возвращает', async () => {
        const store = makeStore(baseState());
        expect(selectIsDealUpToDate(store.getState())).toBe(false);
        await store.dispatch(sendDeal());
        expect(selectIsDealUpToDate(store.getState())).toBe(true);
        await store.dispatch(sendDeal());
        expect(selectIsDealUpToDate(store.getState())).toBe(true);
    });

    it('после удачного сохранения повторный переход запросов не шлёт', async () => {
        const store = makeStore(baseState());
        await store.dispatch(sendDeal());
        store.dispatch(saveDealIfChanged());
        expect(store.getState().dealSend.status).toBe('done');
        expect(mocks.send).toHaveBeenCalledTimes(1);
    });

    it('сборка неизвестна: переход сохраняет', async () => {
        const store = makeStore(baseState());
        store.dispatch(saveDealIfChanged());
        await vi.waitFor(() => expect(store.getState().dealSend.status).toBe('done'));
        expect(mocks.send).toHaveBeenCalledTimes(1);
    });

    it('сделки нет: переход её не создаёт', () => {
        const state = baseState();
        const store = makeStore({ ...state, app: { ...state.app, dealId: null } });
        store.dispatch(saveDealIfChanged());
        expect(mocks.send).not.toHaveBeenCalled();
    });

    it('слепок не записался: сделка остаётся несохранённой', async () => {
        mocks.saveSnapshot.mockImplementation(() => async () => false);
        const store = makeStore(baseState());
        await store.dispatch(sendDeal());
        expect(store.getState().dealSend.saved).toBeNull();
        expect(isDealSaveNeeded(store.getState())).toBe(true);
    });

    it('запись не подтвердилась: следующий переход её повторит', async () => {
        mocks.send.mockResolvedValue({ dealId: 129487, created: false, skipped: [], operationId: 'op-1' });
        mocks.status.mockResolvedValue({ operationId: 'op-1', state: 'not_found', done: false, ok: false, error: null } as unknown as DealSendStatusResponseDto);
        const store = makeStore(baseState());
        await store.dispatch(sendDeal());
        expect(store.getState().dealSend.status).toBe('done');
        expect(isDealSaveNeeded(store.getState())).toBe(true);
    });

    it('«Далее» во время сохранения без новых правок: второго запроса нет', async () => {
        const store = makeStore(baseState());
        const sending = store.dispatch(sendDeal());
        store.dispatch(saveDealIfChanged());
        await sending;
        expect(mocks.send).toHaveBeenCalledTimes(1);
        expect(store.getState().dealSend.resaveQueued).toBe(false);
    });
});
