import { describe, expect, it } from 'vitest';
import {
    resolveReportFrameView,
    resolveReportGate,
    type ReportGate,
    type ReportGateSource,
    type ReportGateSourceState,
} from '../report-gate.util';

/*
 * Каркас страницы блокирует только главный источник вкладки; вкладка без
 * такого источника не показывает ни заставку, ни «нет данных».
 */

const state = (
    overrides: Partial<ReportGateSourceState> = {},
): ReportGateSourceState => ({
    isLoading: false,
    isFetched: true,
    hasData: true,
    isFailed: false,
    ...overrides,
});

const sources = (
    report: ReportGateSourceState,
    calling: ReportGateSourceState,
): Record<ReportGateSource, ReportGateSourceState> => ({ report, calling });

/** Гейт без ожидания: данные есть. */
const NOT_WAITING_WITH_DATA: ReportGate = {
    isPending: false,
    hasData: true,
    isAwaitingRequest: false,
    isFailed: false,
};
/** Гейт без ожидания: ответ пустой. */
const NOT_WAITING_EMPTY: ReportGate = {
    ...NOT_WAITING_WITH_DATA,
    hasData: false,
};
/** Запрос периода запланирован (стрелки). */
const AWAITING_REQUEST: ReportGate = {
    isPending: true,
    hasData: false,
    isAwaitingRequest: true,
    isFailed: false,
};

/** Оба источника ещё не пришли — для проверки, что вкладка на них не смотрит. */
const NOTHING_YET = state({ isLoading: true, isFetched: false, hasData: false });

describe('resolveReportGate — вкладка без блокирующего источника', () => {
    it('заставки и «нет данных» нет, даже если события и звонки не приходили', () => {
        expect(
            resolveReportGate(null, sources(NOTHING_YET, NOTHING_YET)),
        ).toEqual(NOT_WAITING_WITH_DATA);
    });
});

describe('resolveReportGate — блокируют события', () => {
    it('события считаются — страница ждёт', () => {
        const gate = resolveReportGate(
            'report',
            sources(state({ isLoading: true, hasData: false }), state()),
        );
        expect(gate.isPending).toBe(true);
    });

    it('события ещё не запрашивались — страница ждёт', () => {
        const gate = resolveReportGate(
            'report',
            sources(state({ isFetched: false, hasData: false }), state()),
        );
        expect(gate.isPending).toBe(true);
    });

    it('события пришли — страница не ждёт, данные есть', () => {
        expect(
            resolveReportGate('report', sources(state(), NOTHING_YET)),
        ).toEqual(NOT_WAITING_WITH_DATA);
    });

    it('события пришли пустыми — «нет данных»', () => {
        expect(
            resolveReportGate(
                'report',
                sources(state({ hasData: false }), state()),
            ),
        ).toEqual(NOT_WAITING_EMPTY);
    });

    it('звонки не приходили — страницу не держат', () => {
        expect(
            resolveReportGate('report', sources(state(), NOTHING_YET))
                .isPending,
        ).toBe(false);
    });
});

describe('resolveReportGate — блокируют звонки', () => {
    it('статистика звонков считается — страница ждёт, события на это не влияют', () => {
        expect(
            resolveReportGate(
                'calling',
                sources(state(), state({ isLoading: true, hasData: false })),
            ).isPending,
        ).toBe(true);
    });

    it('статистика пришла — страница не ждёт, даже если события ещё идут', () => {
        expect(
            resolveReportGate('calling', sources(NOTHING_YET, state())),
        ).toEqual(NOT_WAITING_WITH_DATA);
    });

    it('статистика пришла пустой — «нет данных»', () => {
        expect(
            resolveReportGate(
                'calling',
                sources(state(), state({ hasData: false })),
            ),
        ).toEqual(NOT_WAITING_EMPTY);
    });
});

describe('resolveReportGate — запрос периода запланирован (стрелки, ~400 мс)', () => {
    it('прежние данные загружены, но запрос нового периода не ушёл — ожидание без данных', () => {
        expect(
            resolveReportGate('report', sources(state(), state()), true),
        ).toEqual(AWAITING_REQUEST);
    });

    it('то же для вкладки, которую блокируют звонки', () => {
        expect(
            resolveReportGate('calling', sources(state(), state()), true),
        ).toEqual(AWAITING_REQUEST);
    });

    it('вкладку без блокирующего источника отметка не держит', () => {
        expect(
            resolveReportGate(null, sources(state(), state()), true),
        ).toEqual(NOT_WAITING_WITH_DATA);
    });

    it('отметки нет — гейт как раньше', () => {
        expect(
            resolveReportGate('report', sources(state(), state()), false),
        ).toEqual(NOT_WAITING_WITH_DATA);
    });
});

describe('resolveReportFrameView — что рисует каркас', () => {
    /** Гейт по состоянию событий (вкладка «События»). */
    const gateOf = (
        report: ReportGateSourceState,
        isPeriodRequestScheduled = false,
    ): ReportGate =>
        resolveReportGate(
            'report',
            sources(report, state()),
            isPeriodRequestScheduled,
        );

    /** Запрошен новый период: строки прежнего очищены, ответ был раньше. */
    const NEW_KEY_LOADING = state({ isLoading: true, hasData: false });

    it('расчёт идёт, кап заставки не истёк — полноэкранная заставка', () => {
        expect(resolveReportFrameView(gateOf(NEW_KEY_LOADING), false)).toBe(
            'processing',
        );
    });

    it('после капа (63 с): данные очищены, запрос идёт — «Отчёт ещё считается», а не строки', () => {
        expect(resolveReportFrameView(gateOf(NEW_KEY_LOADING), true)).toBe(
            'calculating',
        );
    });

    it('после капа «Пересчитать» того же ключа: строки этого ключа остаются', () => {
        expect(
            resolveReportFrameView(gateOf(state({ isLoading: true })), true),
        ).toBe('content');
    });

    it('запрос периода запланирован — лоадер под шапкой, без заставки, строки не рисуются', () => {
        expect(resolveReportFrameView(gateOf(state(), true), false)).toBe(
            'awaiting-request',
        );
        expect(resolveReportFrameView(gateOf(state(), true), true)).toBe(
            'awaiting-request',
        );
    });

    it('ответ пришёл с данными — тело отчёта', () => {
        expect(resolveReportFrameView(gateOf(state()), false)).toBe('content');
    });

    it('ответ пришёл пустым — «Нет данных»', () => {
        expect(
            resolveReportFrameView(gateOf(state({ hasData: false })), true),
        ).toBe('empty');
    });

    it('вкладка без блокирующего источника — тело сразу', () => {
        expect(
            resolveReportFrameView(
                resolveReportGate(null, sources(NOTHING_YET, NOTHING_YET), true),
                false,
            ),
        ).toBe('content');
    });
});

describe('resolveReportGate — запрос упал', () => {
    it('события упали при первой загрузке — не ждём, ошибка (заставки нет)', () => {
        expect(
            resolveReportGate(
                'report',
                sources(
                    state({ isFetched: false, hasData: false, isFailed: true }),
                    state(),
                ),
            ),
        ).toEqual({ ...NOT_WAITING_EMPTY, isFailed: true });
    });

    it('упали звонки, вкладку блокируют события — гейт не видит ошибки', () => {
        expect(
            resolveReportGate(
                'report',
                sources(state(), state({ hasData: false, isFailed: true })),
            ),
        ).toEqual(NOT_WAITING_WITH_DATA);
    });

    it('упали звонки на вкладке «Звонки» — ошибка', () => {
        expect(
            resolveReportGate(
                'calling',
                sources(state(), state({ hasData: false, isFailed: true })),
            ).isFailed,
        ).toBe(true);
    });

    it('повтор пошёл — снова ожидание, а не ошибка', () => {
        const gate = resolveReportGate(
            'report',
            sources(
                state({ isLoading: true, hasData: false, isFailed: true }),
                state(),
            ),
        );
        expect(gate.isFailed).toBe(false);
        expect(gate.isPending).toBe(true);
    });
});

describe('resolveReportFrameView — ошибка', () => {
    const failedGate = (hasData: boolean): ReportGate => ({
        ...NOT_WAITING_EMPTY,
        hasData,
        isFailed: true,
    });

    it('главный источник упал, показать нечего — ошибка с «Повторить», и до, и после капа', () => {
        expect(resolveReportFrameView(failedGate(false), false)).toBe('error');
        expect(resolveReportFrameView(failedGate(false), true)).toBe('error');
    });

    it('упал пересчёт уже показанного ключа — прежние строки того же периода остаются', () => {
        expect(resolveReportFrameView(failedGate(true), false)).toBe('content');
    });

    it('запрос периода запланирован — ожидание важнее прежней ошибки', () => {
        expect(
            resolveReportFrameView(
                { ...failedGate(false), isAwaitingRequest: true },
                false,
            ),
        ).toBe('awaiting-request');
    });
});
