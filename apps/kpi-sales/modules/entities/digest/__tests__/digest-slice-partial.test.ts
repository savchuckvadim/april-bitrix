import { describe, expect, it } from 'vitest';
import { digestActions, digestReducer, type DigestState } from '../model/digest-slice';
import {
    DAY,
    digestReport,
    partialAfterBase,
    partialAfterTasks,
} from './digest-report.fixture';

/**
 * Слайс дайджеста по частям: partial показывает данные и ждёт итог,
 * устаревшие ответы (другой ключ, старше показанного) не откатывают экран,
 * автообновление не прячет готовые разделы.
 */

// Формат requestKey бэка: `day|{date}|{date}|{sortedIds}`.
const KEY = `day|${DAY}|${DAY}|1_2`;
const NEXT_DAY_KEY = 'day|2026-12-24|2026-12-24|1_2';

const initial = (): DigestState => digestReducer(undefined, { type: 'init' });

const reduce = (state: DigestState, ...actions: Parameters<typeof digestReducer>[1][]) =>
    actions.reduce(digestReducer, state);

const loading = (key = KEY) => reduce(initial(), digestActions.pending({ requestKey: key }));

describe('digest-slice: partial', () => {
    it('partial → данные на экране, статус partial (ждём дальше)', () => {
        const data = partialAfterBase();
        const state = reduce(loading(), digestActions.partialArrived({ requestKey: KEY, data }));
        expect(state.status).toBe('partial');
        expect(state.data).toEqual(data);
        expect(state.error).toBeNull();
    });

    it('после A → после B → итог: каждый следующий заменяет, итог — ready', () => {
        const state = reduce(
            loading(),
            digestActions.partialArrived({ requestKey: KEY, data: partialAfterBase() }),
            digestActions.partialArrived({
                requestKey: KEY,
                data: partialAfterTasks({ generatedAt: '2026-12-23T09:00:20.000Z' }),
            }),
        );
        expect(state.data?.sections).toEqual({ tasks: 'ready', presentations: 'pending' });

        const done = reduce(
            state,
            digestActions.arrived({
                requestKey: KEY,
                data: digestReport({ generatedAt: '2026-12-23T09:00:40.000Z' }),
            }),
        );
        expect(done.status).toBe('ready');
        expect(done.data?.sections).toEqual({ tasks: 'ready', presentations: 'ready' });
    });

    it('устаревший requestKey (другой день) — игнорируется', () => {
        const state = reduce(
            loading(NEXT_DAY_KEY),
            digestActions.partialArrived({ requestKey: KEY, data: partialAfterBase() }),
        );
        expect(state.status).toBe('loading');
        expect(state.data).toBeNull();
    });

    it('опоздавший промежуточный старше показанного не откатывает экран', () => {
        const final = digestReport({ generatedAt: '2026-12-23T09:00:40.000Z' });
        const state = reduce(
            loading(),
            digestActions.arrived({ requestKey: KEY, data: final }),
            digestActions.partialArrived({
                requestKey: KEY,
                data: partialAfterBase({ generatedAt: '2026-12-23T09:00:02.000Z' }),
            }),
        );
        expect(state.status).toBe('ready');
        expect(state.data).toEqual(final);
    });

    it('queued после partial (WS успел раньше POST) — остаётся partial', () => {
        const state = reduce(
            loading(),
            digestActions.partialArrived({ requestKey: KEY, data: partialAfterBase() }),
            digestActions.queued({ requestKey: KEY }),
        );
        expect(state.status).toBe('partial');
        expect(state.data).not.toBeNull();
    });

    it('смена дня: прежний день убран, новый показывается по частям', () => {
        const dayOne = reduce(
            loading(),
            digestActions.arrived({ requestKey: KEY, data: digestReport({ done: 9 }) }),
        );
        const switched = reduce(dayOne, digestActions.pending({ requestKey: NEXT_DAY_KEY }));
        expect(switched.data).toBeNull();

        const partial = partialAfterBase({ done: 1 });
        const shown = reduce(
            switched,
            digestActions.partialArrived({ requestKey: NEXT_DAY_KEY, data: partial }),
            // Опоздавший ответ прежнего дня — мимо.
            digestActions.partialArrived({ requestKey: KEY, data: partialAfterTasks() }),
        );
        expect(shown.status).toBe('partial');
        expect(shown.data).toEqual(partial);
        expect(shown.data?.sections).toEqual({ tasks: 'pending', presentations: 'pending' });
    });

    it('автообновление: готовые задачи и презентации не прячутся, основа — новая', () => {
        const ready = reduce(
            loading(),
            digestActions.arrived({ requestKey: KEY, data: digestReport({ done: 3, tasksNow: 4 }) }),
        );
        const refreshed = reduce(
            ready,
            digestActions.queued({ requestKey: KEY }),
            digestActions.partialArrived({
                requestKey: KEY,
                data: partialAfterBase({ done: 6, generatedAt: '2026-12-23T09:05:00.000Z' }),
            }),
        );
        expect(refreshed.status).toBe('partial');
        expect(refreshed.data?.employees[0]!.done.total).toBe(6);
        expect(refreshed.data?.employees[0]!.tasks?.now.total).toBe(4);
        expect(refreshed.data?.presentations).not.toBeNull();
        expect(refreshed.data?.sections).toEqual({ tasks: 'ready', presentations: 'ready' });
    });

    it('«Пересчитать» того же ключа — данные остаются, пока не придут новые', () => {
        const ready = reduce(
            loading(),
            digestActions.arrived({ requestKey: KEY, data: digestReport({ tasksNow: 4 }) }),
        );
        const recount = reduce(
            ready,
            digestActions.pending({ requestKey: KEY }),
            digestActions.partialArrived({
                requestKey: KEY,
                data: partialAfterBase({ generatedAt: '2026-12-23T09:10:00.000Z' }),
            }),
        );
        expect(recount.data?.employees[0]!.tasks?.now.total).toBe(4);
        expect(recount.data?.sections?.tasks).toBe('ready');
    });

    it('ошибка после partial — данные остаются, статус error', () => {
        const state = reduce(
            loading(),
            digestActions.partialArrived({ requestKey: KEY, data: partialAfterBase() }),
            digestActions.failed({ requestKey: KEY, message: 'упал' }),
        );
        expect(state.status).toBe('error');
        expect(state.data?.sections?.tasks).toBe('pending');
    });
});
