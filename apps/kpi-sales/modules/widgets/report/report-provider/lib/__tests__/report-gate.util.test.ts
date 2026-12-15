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
    ...overrides,
});

const sources = (
    report: ReportGateSourceState,
    calling: ReportGateSourceState,
): Record<ReportGateSource, ReportGateSourceState> => ({ report, calling });

/** Оба источника ещё не пришли — для проверки, что вкладка на них не смотрит. */
const NOTHING_YET = state({ isLoading: true, isFetched: false, hasData: false });

describe('resolveReportGate — вкладка без блокирующего источника', () => {
    it('заставки и «нет данных» нет, даже если события и звонки не приходили', () => {
        expect(
            resolveReportGate(null, sources(NOTHING_YET, NOTHING_YET)),
        ).toEqual({ isPending: false, hasData: true, isAwaitingRequest: false });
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
        ).toEqual({ isPending: false, hasData: true, isAwaitingRequest: false });
    });

    it('события пришли пустыми — «нет данных»', () => {
        expect(
            resolveReportGate(
                'report',
                sources(state({ hasData: false }), state()),
            ),
        ).toEqual({ isPending: false, hasData: false, isAwaitingRequest: false });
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
        ).toEqual({ isPending: false, hasData: true, isAwaitingRequest: false });
    });

    it('статистика пришла пустой или с ошибкой — «нет данных»', () => {
        expect(
            resolveReportGate(
                'calling',
                sources(state(), state({ hasData: false })),
            ),
        ).toEqual({ isPending: false, hasData: false, isAwaitingRequest: false });
    });
});

describe('resolveReportGate — запрос периода запланирован (стрелки, ~400 мс)', () => {
    it('прежние данные загружены, но запрос нового периода не ушёл — ожидание без данных', () => {
        expect(
            resolveReportGate('report', sources(state(), state()), true),
        ).toEqual({ isPending: true, hasData: false, isAwaitingRequest: true });
    });

    it('то же для вкладки, которую блокируют звонки', () => {
        expect(
            resolveReportGate('calling', sources(state(), state()), true),
        ).toEqual({ isPending: true, hasData: false, isAwaitingRequest: true });
    });

    it('вкладку без блокирующего источника отметка не держит', () => {
        expect(
            resolveReportGate(null, sources(state(), state()), true),
        ).toEqual({ isPending: false, hasData: true, isAwaitingRequest: false });
    });

    it('отметки нет — гейт как раньше', () => {
        expect(
            resolveReportGate('report', sources(state(), state()), false),
        ).toEqual({ isPending: false, hasData: true, isAwaitingRequest: false });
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
