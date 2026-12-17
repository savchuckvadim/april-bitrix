import { describe, expect, it, vi } from 'vitest';
import { combineReducers, configureStore } from '@reduxjs/toolkit';
import type { RootState } from '@/modules/app/model/store';
import {
    createRequestSequence,
    loadPlanCalendar,
    type PlanCalendarFetch,
} from '../../lib/plan-calendar-load.util';
import { PLANS_BY_DAY_ERRORS } from '../../lib/plans-by-day.texts';
import { runPlansByDayEdit, type PlansByDayEdit } from '../plans-by-day-edit';
import type { PlanCalendar } from '../plans-by-day.types';
import { plansReducer } from '../plans-slice';
import { selectPlanNormsRevision } from '../plans.selectors';

/*
 * Календарь месяца после правки норм. Норму добавили или удалили в
 * карточке норм (другой хук) — версия норм в сторе растёт, и календарь,
 * у которого она в зависимостях загрузки (usePlanCalendar), запрашивает
 * тот же месяц заново — без перезагрузки страницы. Правка не прошла —
 * лишнего запроса нет; правка дня в самом календаре версию норм не
 * трогает — календарь перечитывает себя сам, второго запроса нет.
 */

const SCOPE = { domain: 'april-garant.bitrix24.ru', requesterUserId: '1' };
const MONTH = '2026-12';

const calendarOf = (month: string): PlanCalendar => ({
    enabled: true,
    month,
    days: [],
    users: [],
    reasons: [],
});

const makeStore = () =>
    configureStore({ reducer: combineReducers({ plans: plansReducer }) });
type TestStore = ReturnType<typeof makeStore>;

const revisionOf = (store: TestStore): number =>
    selectPlanNormsRevision(store.getState() as unknown as RootState);

/**
 * Календарь, как его ведёт usePlanCalendar: загрузка при открытии и при
 * каждой новой версии норм (она — в зависимостях эффекта загрузки).
 */
const openCalendar = (store: TestStore) => {
    const fetchCalendar = vi.fn<PlanCalendarFetch>((_scope, month) =>
        Promise.resolve(calendarOf(month)),
    );
    const sequence = createRequestSequence();
    const load = () =>
        loadPlanCalendar(
            {
                scope: SCOPE,
                month: MONTH,
                userIds: [25, 31],
                codes: ['presentations_done'],
            },
            fetchCalendar,
            sequence,
            {
                setCalendar: () => undefined,
                setLoading: () => undefined,
                setError: () => undefined,
            },
        );
    let seen = revisionOf(store);
    void load();
    store.subscribe(() => {
        const revision = revisionOf(store);
        if (revision === seen) return;
        seen = revision;
        void load();
    });
    return { fetchCalendar, load };
};

const envOf = (store: TestStore) => {
    const errors: (string | null)[] = [];
    return {
        errors,
        env: {
            scope: SCOPE,
            dispatch: store.dispatch,
            setBusy: () => undefined,
            setError: (error: string | null) => {
                errors.push(error);
            },
        },
    };
};

const normEdit = (
    action: PlansByDayEdit['action'],
    reload: PlansByDayEdit['reload'],
): PlansByDayEdit => ({
    action,
    fallback: PLANS_BY_DAY_ERRORS.save,
    reload,
    normsChanged: true,
});

describe('календарь после правки норм', () => {
    it('после успешного добавления нормы календарь запрашивается заново — один раз, тот же месяц', async () => {
        const store = makeStore();
        const { fetchCalendar } = openCalendar(store);
        const reloadNorms = vi.fn(() => Promise.resolve());
        const addNorm = vi.fn(() => Promise.resolve({ mirrorQueued: true }));

        const done = await runPlansByDayEdit(
            normEdit(addNorm, reloadNorms),
            envOf(store).env,
        );

        expect(done).toBe(true);
        expect(addNorm).toHaveBeenCalledWith(SCOPE);
        expect(revisionOf(store)).toBe(1);
        expect(fetchCalendar).toHaveBeenCalledTimes(2);
        expect(fetchCalendar.mock.calls[1]?.[1]).toBe(MONTH);
        expect(reloadNorms).toHaveBeenCalledTimes(1);
        expect(store.getState().plans.readyPlansGeneration).toBe(1);
    });

    it('после удаления будущей нормы — тоже', async () => {
        const store = makeStore();
        const { fetchCalendar } = openCalendar(store);

        await runPlansByDayEdit(
            normEdit(
                () => Promise.resolve(),
                () => Promise.resolve(),
            ),
            envOf(store).env,
        );

        expect(fetchCalendar).toHaveBeenCalledTimes(2);
    });

    it('добавление не прошло — версия норм та же, календарь не запрашивается, текст ошибки', async () => {
        const store = makeStore();
        const { fetchCalendar } = openCalendar(store);
        const { env, errors } = envOf(store);

        const done = await runPlansByDayEdit(
            normEdit(
                () => Promise.reject(new Error('network')),
                () => Promise.resolve(),
            ),
            env,
        );

        expect(done).toBe(false);
        expect(revisionOf(store)).toBe(0);
        expect(fetchCalendar).toHaveBeenCalledTimes(1);
        expect(errors.at(-1)).toBe(PLANS_BY_DAY_ERRORS.save);
    });

    it('правка дня в календаре — версия норм не растёт: календарь перечитан один раз своим reload', async () => {
        const store = makeStore();
        const { fetchCalendar, load } = openCalendar(store);

        await runPlansByDayEdit(
            {
                action: () => Promise.resolve(),
                fallback: PLANS_BY_DAY_ERRORS.save,
                reload: load,
            },
            envOf(store).env,
        );

        expect(revisionOf(store)).toBe(0);
        expect(fetchCalendar).toHaveBeenCalledTimes(2);
    });

    it('без пользователя сессии — правка не уходит, версия норм та же', async () => {
        const store = makeStore();
        const { fetchCalendar } = openCalendar(store);
        const { env, errors } = envOf(store);
        const addNorm = vi.fn(() => Promise.resolve());

        const done = await runPlansByDayEdit(
            normEdit(addNorm, () => Promise.resolve()),
            { ...env, scope: null },
        );

        expect(done).toBe(false);
        expect(addNorm).not.toHaveBeenCalled();
        expect(revisionOf(store)).toBe(0);
        expect(fetchCalendar).toHaveBeenCalledTimes(1);
        expect(errors).toEqual([PLANS_BY_DAY_ERRORS.session]);
    });
});
