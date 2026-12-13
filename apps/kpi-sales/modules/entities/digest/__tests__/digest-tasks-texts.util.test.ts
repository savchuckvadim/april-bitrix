import { describe, expect, it } from 'vitest';
import type { DigestTasksCounters } from '../model';
import {
    DIGEST_TASKS_NOT_COUNTED_LINE,
    DIGEST_TASKS_SCOPE_LINE,
    formatMomentOfDay,
    formatTimeOfIso,
    taskHintLines,
    type DigestTasksHintContext,
} from '../lib/digest-tasks-texts.util';

const DAY = '2026-12-11';

/** ISO момента по локальным часам — тесты не зависят от пояса машины. */
const localIso = (day: number, hours: number, minutes: number): string =>
    new Date(2026, 11, day, hours, minutes).toISOString();

const tasks: DigestTasksCounters = {
    morning: { total: 20, night: 2 },
    ever: { total: 127, morning: 20, addedCreated: 101, addedMovedIn: 5, beforeStart: 1, movedAway: 11 },
    now: { total: 116, closedInDay: 90, closedLater: 4, open: 22 },
    closed: { total: 962, inDay: 249, overdue: 554, future: 150, noDeadline: 9 },
};

const context = (overrides: Partial<DigestTasksHintContext> = {}): DigestTasksHintContext => ({
    meta: { dayStart: localIso(11, 9, 0), computedAt: localIso(12, 9, 40) },
    date: DAY,
    isPastDay: false,
    ...overrides,
});

describe('taskHintLines — подсказки к числам задач', () => {
    it('«С утра»: начало рабочего дня и поставленные ночью', () => {
        expect(taskHintLines('tasksMorning', tasks, context())).toEqual([
            'Задачи, открытые в начале рабочего дня (09:00) со сроком на этот день. ' +
                'Из них поставлено ночью/до начала дня: 2.',
            DIGEST_TASKS_SCOPE_LINE,
        ]);
    });

    it('«С утра» до начала рабочего дня — «рабочий день ещё не начался»', () => {
        const [line] = taskHintLines('tasksMorning', { ...tasks, morning: null }, context());
        expect(line).toContain('Рабочий день ещё не начался');
        expect(line).toContain('09:00');
    });

    it('«Хоть раз»: все части разбивки и «перенесены на другие дни»', () => {
        expect(taskHintLines('tasksEver', tasks, context())[0]).toBe(
            'Срок хоть раз стоял на этот день, даже если потом перенесли. ' +
                'С утра 20 · поставлено днём 101 · перенесено на этот день 5 · ' +
                'были только до начала дня 1. Потом перенесены на другие дни: 11.',
        );
    });

    it('«Сейчас на день»: сегодня — без момента подсчёта', () => {
        expect(taskHintLines('tasksNow', tasks, context())[0]).toBe(
            'Срок сейчас в этом дне. Закрыто в этот день 90 · закрыто позже 4 · открыто 22.',
        );
    });

    it('«Сейчас на день»: прошлый день — «на момент подсчёта»', () => {
        const [line] = taskHintLines('tasksNow', tasks, context({ isPastDay: true }));
        expect(line).toMatch(/На момент подсчёта 12\.12 09:40\.$/);
    });

    it('«Закрыто»: разбивка по сроку', () => {
        expect(taskHintLines('tasksClosed', tasks, context())[0]).toBe(
            'Закрыто в этот день. Со сроком на этот день 249 · старые просроченные 554 · ' +
                'на будущее 150 · без срока 9.',
        );
    });

    it('у всех колонок общая строка про группу обзвона', () => {
        for (const code of ['tasksMorning', 'tasksEver', 'tasksNow', 'tasksClosed'] as const) {
            const lines = taskHintLines(code, tasks, context());
            expect(lines[lines.length - 1]).toBe(DIGEST_TASKS_SCOPE_LINE);
        }
    });

    it('задачи по сотруднику не посчитаны — пояснение вместо чисел', () => {
        expect(taskHintLines('tasksEver', null, context())).toEqual([
            DIGEST_TASKS_NOT_COUNTED_LINE,
            DIGEST_TASKS_SCOPE_LINE,
        ]);
    });

    it('нет начала рабочего дня — без скобок', () => {
        const [line] = taskHintLines('tasksMorning', tasks, context({ meta: null }));
        expect(line).toContain('в начале рабочего дня со сроком');
    });
});

describe('formatTimeOfIso / formatMomentOfDay', () => {
    it('время и момент относительно дня дайджеста', () => {
        expect(formatTimeOfIso(localIso(11, 9, 5))).toBe('09:05');
        expect(formatTimeOfIso(null)).toBeNull();
        expect(formatTimeOfIso('не дата')).toBeNull();
        expect(formatMomentOfDay(localIso(11, 18, 5), DAY)).toBe('18:05');
        expect(formatMomentOfDay(localIso(10, 18, 5), DAY)).toBe('10.12 18:05');
    });
});
