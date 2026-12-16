import { describe, expect, it } from 'vitest';
import type { PlanCalendar } from '../../model/plans-by-day.types';
import {
    calendarForMonth,
    createRequestSequence,
    loadPlanCalendar,
    type PlanCalendarFetch,
    type PlanCalendarLoadRequest,
    type PlanCalendarLoadSink,
} from '../plan-calendar-load.util';
import {
    PLANS_BY_DAY_ERRORS,
    PLANS_BY_DAY_TEXT,
} from '../plans-by-day.texts';

/*
 * Загрузка календаря месяца: нет сотрудников — загрузки нет («Загружаем
 * календарь…» не висит рядом с «В структуре нет сотрудников»); ответ за
 * прежний месяц, пришедший последним, не затирает новый и не снимает
 * «загружаем»; месяц вне 2000–2100 — текст, запроса нет. Экран видит
 * только календарь выбранного месяца: сетки прежнего (и правки с неё в
 * чужой месяц) после смены месяца нет.
 */

const SCOPE = { domain: 'april-garant.bitrix24.ru', requesterUserId: '1' };

const calendarOf = (month: string): PlanCalendar => ({
    enabled: true,
    month,
    days: [],
    users: [],
    reasons: [],
});

/** Запоминает, что и в каком порядке писала загрузка. */
const recordingSink = () => {
    const state: {
        calendar: PlanCalendar | null;
        loading: boolean;
        error: string | null;
        loadingWrites: boolean[];
    } = { calendar: null, loading: true, error: null, loadingWrites: [] };
    const sink: PlanCalendarLoadSink = {
        setCalendar: calendar => {
            state.calendar = calendar;
        },
        setLoading: loading => {
            state.loading = loading;
            state.loadingWrites.push(loading);
        },
        setError: error => {
            state.error = error;
        },
    };
    return { state, sink };
};

/** Ответ ручки, который тест отдаёт, когда захочет. */
const deferred = <T>() => {
    let resolve: (value: T) => void = () => undefined;
    let reject: (reason: unknown) => void = () => undefined;
    const promise = new Promise<T>((ok, fail) => {
        resolve = ok;
        reject = fail;
    });
    return { promise, resolve, reject };
};

const request = (
    patch: Partial<PlanCalendarLoadRequest> = {},
): PlanCalendarLoadRequest => ({
    scope: SCOPE,
    month: '2026-12',
    userIds: [25, 31],
    codes: ['calls_done'],
    ...patch,
});

describe('loadPlanCalendar — нет сотрудников', () => {
    it('запроса нет, «загружаем» снят, календарь пуст', async () => {
        const calls: string[] = [];
        const fetchCalendar: PlanCalendarFetch = (_scope, month) => {
            calls.push(month);
            return Promise.resolve(calendarOf(month));
        };
        const { state, sink } = recordingSink();
        await loadPlanCalendar(
            request({ userIds: [] }),
            fetchCalendar,
            createRequestSequence(),
            sink,
        );
        expect(calls).toEqual([]);
        expect(state.loading).toBe(false);
        expect(state.calendar).toBeNull();
        expect(state.error).toBeNull();
    });
});

describe('loadPlanCalendar — смена месяца', () => {
    it('пока грузится новый месяц, ответ прежнего не пишется и «загружаем» не снимает', async () => {
        const answers = new Map([
            ['2026-11', deferred<PlanCalendar>()],
            ['2026-12', deferred<PlanCalendar>()],
        ]);
        const fetchCalendar: PlanCalendarFetch = (_scope, month) =>
            answers.get(month)!.promise;
        const sequence = createRequestSequence();
        const { state, sink } = recordingSink();

        const november = loadPlanCalendar(
            request({ month: '2026-11' }),
            fetchCalendar,
            sequence,
            sink,
        );
        const december = loadPlanCalendar(
            request({ month: '2026-12' }),
            fetchCalendar,
            sequence,
            sink,
        );

        // Ноябрь ещё в пути: «загружаем» не снимается его ответом
        answers.get('2026-11')!.resolve(calendarOf('2026-11'));
        await november;
        expect(state.calendar).toBeNull();
        expect(state.loading).toBe(true);

        answers.get('2026-12')!.resolve(calendarOf('2026-12'));
        await december;
        expect(state.calendar?.month).toBe('2026-12');
        expect(state.loading).toBe(false);
    });

    it('новый месяц пришёл раньше — поздний ответ старого его не затирает', async () => {
        const answers = new Map([
            ['2026-11', deferred<PlanCalendar>()],
            ['2026-12', deferred<PlanCalendar>()],
        ]);
        const fetchCalendar: PlanCalendarFetch = (_scope, month) =>
            answers.get(month)!.promise;
        const sequence = createRequestSequence();
        const { state, sink } = recordingSink();

        const november = loadPlanCalendar(
            request({ month: '2026-11' }),
            fetchCalendar,
            sequence,
            sink,
        );
        const december = loadPlanCalendar(
            request({ month: '2026-12' }),
            fetchCalendar,
            sequence,
            sink,
        );
        answers.get('2026-12')!.resolve(calendarOf('2026-12'));
        await december;
        const writesAfterDecember = state.loadingWrites.length;

        answers.get('2026-11')!.resolve(calendarOf('2026-11'));
        await november;
        expect(state.calendar?.month).toBe('2026-12');
        expect(state.loadingWrites).toHaveLength(writesAfterDecember);
    });

    it('упавший запрос прежнего месяца не пишет ошибку поверх нового', async () => {
        const answers = new Map([
            ['2026-11', deferred<PlanCalendar>()],
            ['2026-12', deferred<PlanCalendar>()],
        ]);
        const fetchCalendar: PlanCalendarFetch = (_scope, month) =>
            answers.get(month)!.promise;
        const sequence = createRequestSequence();
        const { state, sink } = recordingSink();

        const november = loadPlanCalendar(
            request({ month: '2026-11' }),
            fetchCalendar,
            sequence,
            sink,
        );
        const december = loadPlanCalendar(
            request({ month: '2026-12' }),
            fetchCalendar,
            sequence,
            sink,
        );
        answers.get('2026-12')!.resolve(calendarOf('2026-12'));
        await december;
        answers.get('2026-11')!.reject(new Error('Network Error'));
        await november;
        expect(state.error).toBeNull();
        expect(state.calendar?.month).toBe('2026-12');
    });

    it('один запрос: ответ пишется, сбой — текстом', async () => {
        const ok = recordingSink();
        await loadPlanCalendar(
            request(),
            () => Promise.resolve(calendarOf('2026-12')),
            createRequestSequence(),
            ok.sink,
        );
        expect(ok.state.calendar?.month).toBe('2026-12');
        expect(ok.state.loadingWrites).toEqual([true, false]);

        const failed = recordingSink();
        await loadPlanCalendar(
            request(),
            () => Promise.reject(new Error('Network Error')),
            createRequestSequence(),
            failed.sink,
        );
        expect(failed.state.error).toBe(PLANS_BY_DAY_ERRORS.load);
        expect(failed.state.loading).toBe(false);
    });
});

describe('loadPlanCalendar — до запроса', () => {
    it('месяц вне 2000–2100 — текст, запроса нет', async () => {
        const calls: string[] = [];
        const fetchCalendar: PlanCalendarFetch = (_scope, month) => {
            calls.push(month);
            return Promise.resolve(calendarOf(month));
        };
        for (const month of ['1999-12', '2101-01', '0201-05']) {
            const { state, sink } = recordingSink();
            await loadPlanCalendar(
                request({ month }),
                fetchCalendar,
                createRequestSequence(),
                sink,
            );
            expect(state.error).toBe(PLANS_BY_DAY_TEXT.calendar.badMonth);
            expect(state.loading).toBe(false);
        }
        expect(calls).toEqual([]);
    });

    it('нет сессии — «переоткройте приложение», запроса нет', async () => {
        const { state, sink } = recordingSink();
        let called = false;
        await loadPlanCalendar(
            request({ scope: null }),
            () => {
                called = true;
                return Promise.resolve(calendarOf('2026-12'));
            },
            createRequestSequence(),
            sink,
        );
        expect(called).toBe(false);
        expect(state.error).toBe(PLANS_BY_DAY_ERRORS.session);
        expect(state.loading).toBe(false);
    });
});

describe('calendarForMonth — смена месяца', () => {
    it('календарь другого месяца не отдаётся, своего — отдаётся', () => {
        const november = calendarOf('2026-11');
        expect(calendarForMonth(november, '2026-11')).toBe(november);
        expect(calendarForMonth(november, '2026-12')).toBeNull();
        expect(calendarForMonth(null, '2026-12')).toBeNull();
    });

    it('новый месяц не загрузился — сетки прежнего нет, только ошибка', async () => {
        const sequence = createRequestSequence();
        const { state, sink } = recordingSink();
        await loadPlanCalendar(
            request({ month: '2026-11' }),
            () => Promise.resolve(calendarOf('2026-11')),
            sequence,
            sink,
        );
        expect(calendarForMonth(state.calendar, '2026-11')?.month).toBe(
            '2026-11',
        );

        // Выбрали декабрь: пока грузится — сетки нет (не ноябрьская)
        const answer = deferred<PlanCalendar>();
        const december = loadPlanCalendar(
            request({ month: '2026-12' }),
            () => answer.promise,
            sequence,
            sink,
        );
        expect(state.loading).toBe(true);
        expect(calendarForMonth(state.calendar, '2026-12')).toBeNull();

        // Декабрь упал — сетки по-прежнему нет, править ноябрь неоткуда
        answer.reject(new Error('Network Error'));
        await december;
        expect(state.error).toBe(PLANS_BY_DAY_ERRORS.load);
        expect(state.loading).toBe(false);
        expect(calendarForMonth(state.calendar, '2026-12')).toBeNull();
    });

    it('перечитывание того же месяца (после правки) сетку не прячет', async () => {
        const sequence = createRequestSequence();
        const { state, sink } = recordingSink();
        await loadPlanCalendar(
            request(),
            () => Promise.resolve(calendarOf('2026-12')),
            sequence,
            sink,
        );
        const answer = deferred<PlanCalendar>();
        const reload = loadPlanCalendar(
            request(),
            () => answer.promise,
            sequence,
            sink,
        );
        expect(calendarForMonth(state.calendar, '2026-12')?.month).toBe(
            '2026-12',
        );
        answer.resolve(calendarOf('2026-12'));
        await reload;
        expect(calendarForMonth(state.calendar, '2026-12')?.month).toBe(
            '2026-12',
        );
    });
});
