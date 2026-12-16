import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { RootState } from '@/modules/app/model/store';
import { EReportDateMode } from '@/modules/entities/report/model/types/report/report-type';
import { reportFilterDraftActions as draftActions } from '../filter-draft/report-filter-draft.slice';
import {
    applyFilterDraft,
    openFilterDraft,
} from '../filter-draft/report-filter-draft.thunks';
import {
    returnToFilterPeriod,
    selectQuickPeriodMode,
    shiftReportPeriod,
} from '../quick-period.thunk';
import {
    CURRENT,
    filterOf,
    makeQuickPeriodStore,
    NOVEMBER_RANGE,
    shownOf,
    TODAY,
    type TestStore,
} from './quick-period.fixtures';

/*
 * Периоды в шапке (решение владельца 15.12): «День / Неделя / Месяц» —
 * всегда ТЕКУЩИЙ период режима и режим фильтра; стрелки — навигация поверх
 * фильтра (фильтр и черновик панели не меняются); «К текущему» и
 * «Применить» листание сбрасывают. Запросы данных замоканы: пишется, по
 * какому показанному периоду ушёл запрос и стояла ли в этот момент отметка
 * «запрос периода запланирован».
 */

const { requests } = vi.hoisted(() => ({
    requests: [] as {
        mode: string;
        from: string;
        to: string;
        scheduled: boolean;
    }[],
}));

vi.mock('../request-active-report-data.thunk', () => ({
    requestActiveReportData:
        () => (_dispatch: unknown, getState: () => RootState) => {
            const { report } = getState();
            requests.push({
                mode: report.date.mode,
                from: report.date.from,
                to: report.date.to,
                scheduled: report.isPeriodRequestScheduled,
            });
        },
}));

const DAY = EReportDateMode.TODAY;
const WEEK = EReportDateMode.WEEK;
const MONTH = EReportDateMode.MONTH;
const RANGE = EReportDateMode.RANGE;

const monthStore = (): TestStore =>
    makeQuickPeriodStore({ period: { mode: MONTH, from: '', to: '' } });

const isScheduled = (store: TestStore): boolean =>
    store.getState().report.isPeriodRequestScheduled;

/** Нажатия стрелок и пауза — запрос ушёл. */
const shiftAndSettle = (store: TestStore, ...steps: (1 | -1)[]): void => {
    steps.forEach(step => store.dispatch(shiftReportPeriod(step)));
    vi.advanceTimersByTime(400);
};

beforeEach(() => {
    requests.length = 0;
    vi.useFakeTimers();
    vi.setSystemTime(TODAY);
});

afterEach(() => {
    vi.useRealTimers();
});

describe('главный тест владельца: режимы в шапке — всегда текущий период', () => {
    it('Декабрь → «Неделя» → «Месяц» → … сколько угодно раз: 14–20.12 и декабрь', () => {
        const store = monthStore();
        expect(shownOf(store)).toEqual({ mode: MONTH, ...CURRENT.month });

        for (let round = 0; round < 6; round += 1) {
            store.dispatch(selectQuickPeriodMode(WEEK));
            expect(shownOf(store)).toEqual({ mode: WEEK, ...CURRENT.week });
            expect(store.getState().report.date).not.toHaveProperty('anchor');

            store.dispatch(selectQuickPeriodMode(MONTH));
            expect(shownOf(store)).toEqual({ mode: MONTH, ...CURRENT.month });
            expect(store.getState().report.date).not.toHaveProperty('anchor');
        }
        // Каждое переключение — запрос по текущему периоду, ни одного прошлого
        expect(
            requests.every(
                call =>
                    (call.from === CURRENT.week.from && call.to === CURRENT.week.to) ||
                    (call.from === CURRENT.month.from && call.to === CURRENT.month.to),
            ),
        ).toBe(true);
    });

    it('после листания стрелками режим — текущий, а не от пролистанного', () => {
        const store = monthStore();
        shiftAndSettle(store, -1, -1); // октябрь
        expect(shownOf(store)).toMatchObject({ from: '2026-10-01' });

        store.dispatch(selectQuickPeriodMode(WEEK));
        expect(shownOf(store)).toEqual({ mode: WEEK, ...CURRENT.week });

        shiftAndSettle(store, -1); // 7–13 декабря
        store.dispatch(selectQuickPeriodMode(MONTH));
        expect(shownOf(store)).toEqual({ mode: MONTH, ...CURRENT.month });

        store.dispatch(selectQuickPeriodMode(DAY));
        expect(shownOf(store)).toEqual({ mode: DAY, ...CURRENT.day });
    });

    it('режим шапки становится режимом фильтра; даты — текущие', () => {
        const store = makeQuickPeriodStore();
        store.dispatch(selectQuickPeriodMode(WEEK));
        expect(filterOf(store)).toEqual({ mode: WEEK, ...CURRENT.week });
    });

    it('открытая панель фильтров получает режим шапки (одно состояние)', () => {
        const store = makeQuickPeriodStore();
        store.dispatch(openFilterDraft());
        store.dispatch(draftActions.usersChanged([2]));
        store.dispatch(selectQuickPeriodMode(MONTH));
        const draft = store.getState().reportFilterDraft;
        expect(draft.date).toEqual({ mode: MONTH, ...CURRENT.month });
        expect(draft.userIds).toEqual([2]);
    });

    it('нажали уже выбранный режим на текущем периоде — ни изменений, ни запроса', () => {
        const store = monthStore();
        const before = store.getState().report;
        store.dispatch(selectQuickPeriodMode(MONTH));
        expect(store.getState().report).toBe(before);
        expect(requests).toEqual([]);
    });
});

describe('стрелки: навигация от текущего, фильтр не меняется', () => {
    it('месяц: назад — ноябрь, октябрь; вперёд — ноябрь, декабрь; дальше — нельзя', () => {
        const store = monthStore();
        shiftAndSettle(store, -1);
        expect(shownOf(store)).toEqual({
            mode: MONTH,
            from: '2026-11-01',
            to: '2026-11-30',
        });
        shiftAndSettle(store, -1);
        expect(shownOf(store)).toMatchObject({ from: '2026-10-01', to: '2026-10-31' });
        shiftAndSettle(store, 1, 1);
        expect(shownOf(store)).toEqual({ mode: MONTH, ...CURRENT.month });

        const before = store.getState().report;
        store.dispatch(shiftReportPeriod(1));
        expect(store.getState().report).toBe(before);
        expect(isScheduled(store)).toBe(false);
    });

    it('неделя: от текущей назад — 7–13 декабря', () => {
        const store = makeQuickPeriodStore({ period: { mode: WEEK, from: '', to: '' } });
        shiftAndSettle(store, -1);
        expect(shownOf(store)).toEqual({
            mode: WEEK,
            from: '2026-12-07',
            to: '2026-12-13',
        });
    });

    it('фильтр и черновик открытой панели листанием не меняются', () => {
        const store = monthStore();
        store.dispatch(openFilterDraft());
        shiftAndSettle(store, -1, -1);
        expect(filterOf(store)).toEqual({ mode: MONTH, ...CURRENT.month });
        expect(store.getState().reportFilterDraft.date).toEqual({
            mode: MONTH,
            ...CURRENT.month,
        });
    });

    it('подпись сразу, запрос — после паузы; три нажатия — один запрос', () => {
        const store = monthStore();
        store.dispatch(shiftReportPeriod(-1));
        vi.advanceTimersByTime(300);
        store.dispatch(shiftReportPeriod(-1));
        vi.advanceTimersByTime(300);
        store.dispatch(shiftReportPeriod(-1));
        expect(shownOf(store)).toMatchObject({ from: '2026-09-01' });
        expect(requests).toEqual([]);
        vi.advanceTimersByTime(400);
        expect(requests).toEqual([
            {
                mode: MONTH,
                from: '2026-09-01',
                to: '2026-09-30',
                scheduled: true,
            },
        ]);
    });
});

describe('«К текущему»', () => {
    it('после листания — снова текущий период фильтра, запрос сразу', () => {
        const store = monthStore();
        shiftAndSettle(store, -1, -1);
        requests.length = 0;
        store.dispatch(returnToFilterPeriod());
        expect(shownOf(store)).toEqual({ mode: MONTH, ...CURRENT.month });
        expect(store.getState().report.date).not.toHaveProperty('anchor');
        expect(requests).toEqual([
            { mode: MONTH, ...CURRENT.month, scheduled: false },
        ]);
    });

    it('у «Диапазона» — даты диапазона из фильтра', () => {
        const store = makeQuickPeriodStore();
        shiftAndSettle(store, -1);
        store.dispatch(returnToFilterPeriod());
        expect(shownOf(store)).toEqual(NOVEMBER_RANGE);
    });
});

describe('«Диапазон» в фильтре: шапка и стрелки', () => {
    it('стрелки сдвигают диапазон на его длину (20 дней), фильтр прежний', () => {
        const store = makeQuickPeriodStore();
        shiftAndSettle(store, -1);
        expect(shownOf(store)).toEqual({
            mode: RANGE,
            from: '2026-10-12',
            to: '2026-10-31',
        });
        shiftAndSettle(store, -1);
        expect(shownOf(store)).toEqual({
            mode: RANGE,
            from: '2026-09-22',
            to: '2026-10-11',
        });
        expect(filterOf(store)).toEqual(NOVEMBER_RANGE);
        shiftAndSettle(store, 1, 1);
        expect(shownOf(store)).toEqual(NOVEMBER_RANGE);
    });

    it('вперёд за сегодня диапазон не уходит', () => {
        const store = makeQuickPeriodStore({
            period: { mode: RANGE, from: '2026-12-01', to: '2026-12-15' },
        });
        store.dispatch(shiftReportPeriod(1));
        expect(shownOf(store)).toMatchObject({ from: '2026-12-01', to: '2026-12-15' });
        expect(isScheduled(store)).toBe(false);
    });

    it('кнопки режимов переключают с диапазона на текущий день, неделю, месяц', () => {
        const store = makeQuickPeriodStore();
        shiftAndSettle(store, -1);
        store.dispatch(selectQuickPeriodMode(WEEK));
        expect(shownOf(store)).toEqual({ mode: WEEK, ...CURRENT.week });
        expect(filterOf(store)).toEqual({ mode: WEEK, ...CURRENT.week });
    });
});

describe('«Применить» в фильтре сбрасывает листание', () => {
    it('панель показывает период фильтра; «Применить» открывает его', () => {
        const store = monthStore();
        shiftAndSettle(store, -1); // ноябрь
        store.dispatch(openFilterDraft());
        expect(store.getState().reportFilterDraft.date).toEqual({
            mode: MONTH,
            ...CURRENT.month,
        });
        requests.length = 0;

        store.dispatch(applyFilterDraft());
        expect(shownOf(store)).toEqual({ mode: MONTH, ...CURRENT.month });
        expect(requests).toEqual([
            { mode: MONTH, ...CURRENT.month, scheduled: false },
        ]);
    });

    it('«Неделя» в панели после листания — текущая неделя', () => {
        const store = monthStore();
        shiftAndSettle(store, -1, -1);
        store.dispatch(openFilterDraft());
        store.dispatch(draftActions.dateModeChanged({ mode: WEEK }));
        store.dispatch(draftActions.dateModeChanged({ mode: MONTH }));
        store.dispatch(draftActions.dateModeChanged({ mode: WEEK }));
        store.dispatch(applyFilterDraft());
        expect(shownOf(store)).toEqual({ mode: WEEK, ...CURRENT.week });
        expect(filterOf(store)).toEqual({ mode: WEEK, ...CURRENT.week });
    });
});

describe('отметка «запрос периода запланирован» (окно ~400 мс) не залипает', () => {
    it('стрелка: отметка с нажатия до запроса, снимается после него', () => {
        const store = monthStore();
        store.dispatch(shiftReportPeriod(-1));
        expect(isScheduled(store)).toBe(true);
        vi.advanceTimersByTime(399);
        expect(isScheduled(store)).toBe(true);
        expect(requests).toEqual([]);
        vi.advanceTimersByTime(1);
        expect(requests).toHaveLength(1);
        // Запрос ушёл, пока отметка ещё стояла: строки прежнего периода не мелькнули
        expect(requests[0]?.scheduled).toBe(true);
        expect(isScheduled(store)).toBe(false);
    });

    it('стрелка, затем режим: отметка снята сразу, отложенный запрос отменён', () => {
        const store = monthStore();
        store.dispatch(shiftReportPeriod(-1));
        store.dispatch(selectQuickPeriodMode(WEEK));
        expect(isScheduled(store)).toBe(false);
        vi.advanceTimersByTime(1000);
        expect(isScheduled(store)).toBe(false);
        // Один запрос — по выбранному режиму; ушёл, пока отметка ещё
        // стояла (снимается сразу после него), прежние строки не мелькнули.
        expect(requests).toEqual([
            { mode: WEEK, ...CURRENT.week, scheduled: true },
        ]);
    });

    it('стрелка, затем тот же режим: возврат к текущему, отметка снята', () => {
        const store = monthStore();
        store.dispatch(shiftReportPeriod(-1));
        store.dispatch(selectQuickPeriodMode(MONTH));
        expect(shownOf(store)).toEqual({ mode: MONTH, ...CURRENT.month });
        expect(isScheduled(store)).toBe(false);
        vi.advanceTimersByTime(1000);
        expect(requests).toHaveLength(1);
    });

    it('стрелка, затем «К текущему»: отметка снята, лишнего запроса нет', () => {
        const store = monthStore();
        store.dispatch(shiftReportPeriod(-1));
        store.dispatch(returnToFilterPeriod());
        expect(isScheduled(store)).toBe(false);
        vi.advanceTimersByTime(1000);
        expect(isScheduled(store)).toBe(false);
        expect(requests).toEqual([
            { mode: MONTH, ...CURRENT.month, scheduled: true },
        ]);
    });

    it('стрелка, затем «Применить»: отметка снята после запроса, таймер отменён', () => {
        const store = monthStore();
        store.dispatch(openFilterDraft());
        store.dispatch(shiftReportPeriod(-1));
        store.dispatch(applyFilterDraft());
        expect(isScheduled(store)).toBe(false);
        vi.advanceTimersByTime(1000);
        expect(isScheduled(store)).toBe(false);
        expect(requests).toEqual([
            // запрос «Применить» уходит, пока отметка ещё стоит, — и только он
            { mode: MONTH, ...CURRENT.month, scheduled: true },
        ]);
    });

    it('режим без задержки отметку не ставит', () => {
        const store = makeQuickPeriodStore();
        store.dispatch(selectQuickPeriodMode(MONTH));
        expect(isScheduled(store)).toBe(false);
        expect(requests).toEqual([
            { mode: MONTH, ...CURRENT.month, scheduled: false },
        ]);
    });
});
