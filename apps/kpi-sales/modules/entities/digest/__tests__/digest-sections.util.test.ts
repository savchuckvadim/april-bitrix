import { describe, expect, it } from 'vitest';
import {
    digestSectionsOf,
    hasPendingSections,
    isOlderDigest,
    mergeDigestPartial,
    settleDigestSections,
} from '../lib/digest-sections.util';
import { isDigestAwaiting, isDigestBusy } from '../lib/digest-status.util';
import {
    digestReport,
    partialAfterBase,
    partialAfterTasks,
    presentationsOf,
} from './digest-report.fixture';

describe('digestSectionsOf — разделы ответа', () => {
    it('промежуточный — как прислал бэк', () => {
        expect(digestSectionsOf(partialAfterBase())).toEqual({
            tasks: 'pending',
            presentations: 'pending',
        });
    });

    it('нет поля (старый бэк, конверт до выкладки) — всё готово', () => {
        const old = { ...digestReport(), sections: undefined };
        expect(digestSectionsOf(old)).toEqual({ tasks: 'ready', presentations: 'ready' });
    });

    it('нет поля и презентаций нет — сбой выборки, а не «загружается»', () => {
        const old = { ...digestReport({ sales: null }), sections: undefined };
        expect(digestSectionsOf(old).presentations).toBe('failed');
    });

    it('hasPendingSections', () => {
        expect(hasPendingSections(digestSectionsOf(partialAfterTasks()))).toBe(true);
        expect(hasPendingSections(digestSectionsOf(digestReport()))).toBe(false);
    });
});

describe('settleDigestSections — запрос закончился без раздела', () => {
    const pending = digestSectionsOf(partialAfterBase());

    it('запрос в работе — «ещё считается»', () => {
        expect(settleDigestSections(pending, true)).toEqual(pending);
    });

    it('запрос закончился ошибкой — «не загрузилось», готовое и off не трогаем', () => {
        expect(settleDigestSections(pending, false)).toEqual({
            tasks: 'failed',
            presentations: 'failed',
        });
        expect(
            settleDigestSections({ tasks: 'off', presentations: 'pending' }, false),
        ).toEqual({ tasks: 'off', presentations: 'failed' });
    });
});

describe('isOlderDigest — опоздавший ответ', () => {
    const shown = digestReport({ generatedAt: '2026-12-23T09:00:05.000Z' });

    it('собран раньше показанного — старше', () => {
        expect(isOlderDigest(partialAfterBase({ generatedAt: '2026-12-23T09:00:01.000Z' }), shown)).toBe(true);
    });

    it('позже, то же время, нечего сравнивать или неверная дата — не старше', () => {
        expect(isOlderDigest(partialAfterBase({ generatedAt: '2026-12-23T09:05:00.000Z' }), shown)).toBe(false);
        expect(isOlderDigest(partialAfterBase({ generatedAt: shown.generatedAt }), shown)).toBe(false);
        expect(isOlderDigest(partialAfterBase(), null)).toBe(false);
        expect(isOlderDigest(partialAfterBase({ generatedAt: 'мусор' }), shown)).toBe(false);
    });
});

describe('mergeDigestPartial — готовые разделы не прячутся', () => {
    it('показанного нет (новый день/выборка) — промежуточный как есть', () => {
        const next = partialAfterBase();
        expect(mergeDigestPartial(null, next)).toBe(next);
    });

    it('автообновление: новая основа, задачи и презентации — прежние до прихода новых', () => {
        const shown = digestReport({ done: 3, tasksNow: 4, sales: 2 });
        const next = partialAfterBase({ done: 5, generatedAt: '2026-12-23T09:05:00.000Z' });

        const merged = mergeDigestPartial(shown, next);

        expect(merged.employees[0]!.done.total).toBe(5);
        expect(merged.employees[0]!.tasks?.now.total).toBe(4);
        expect(merged.employees[0]!.expired.total).toBe(1);
        expect(merged.summary.totals.done.total).toBe(10);
        expect(merged.summary.tasks?.now.total).toBe(4);
        expect(merged.summary.usersCount).toBe(3);
        expect(merged.summary.totals.expired.total).toBe(2);
        expect(merged.tasksMeta).toEqual(shown.tasksMeta);
        expect(merged.presentations).toEqual(presentationsOf(2));
        expect(merged.sections).toEqual({ tasks: 'ready', presentations: 'ready' });
    });

    it('раздел, которого для ключа ещё не было, остаётся pending', () => {
        const shown = partialAfterBase();
        const next = partialAfterTasks({ generatedAt: '2026-12-23T09:00:20.000Z' });

        const merged = mergeDigestPartial(shown, next);

        expect(merged).toBe(next);
        expect(merged.sections).toEqual({ tasks: 'ready', presentations: 'pending' });
        expect(merged.presentations).toBeNull();
    });

    it('сбой и off у показанного тоже не прячутся за «загружается»', () => {
        const shown = digestReport({
            tasksNow: null,
            sales: null,
            sections: { tasks: 'off', presentations: 'failed' },
        });
        const merged = mergeDigestPartial(shown, partialAfterBase());
        expect(merged.sections).toEqual({ tasks: 'off', presentations: 'failed' });
    });

    it('новый раздел готов — берётся новый, а не прежний', () => {
        const shown = digestReport({ tasksNow: 4, sales: 2 });
        const next = partialAfterTasks({ tasksNow: 7 });

        const merged = mergeDigestPartial(shown, next);

        expect(merged.employees[0]!.tasks?.now.total).toBe(7);
        expect(merged.summary.usersCount).toBe(3);
        expect(merged.presentations).toEqual(presentationsOf(2));
        expect(merged.sections).toEqual({ tasks: 'ready', presentations: 'ready' });
    });

    it('«Данные на» и время сборки — нового ответа', () => {
        const shown = digestReport({ dataAsOf: '2026-12-23T08:00:00.000Z' });
        const next = partialAfterBase({
            generatedAt: '2026-12-23T09:05:00.000Z',
            dataAsOf: '2026-12-23T09:00:00.000Z',
        });
        const merged = mergeDigestPartial(shown, next);
        expect(merged.generatedAt).toBe(next.generatedAt);
        expect(merged.dataAsOf).toBe(next.dataAsOf);
    });

    it('итог (без pending) заменяет показанное целиком', () => {
        const next = digestReport({ done: 9 });
        expect(mergeDigestPartial(digestReport(), next)).toBe(next);
    });
});

describe('isDigestAwaiting / isDigestBusy', () => {
    it('partial ждёт итог, как queued', () => {
        expect(isDigestAwaiting('partial')).toBe(true);
        expect(isDigestAwaiting('queued')).toBe(true);
        expect(isDigestAwaiting('ready')).toBe(false);
        expect(isDigestAwaiting('loading')).toBe(false);
    });

    it('busy — ещё и загрузка; ready, error, idle — нет', () => {
        expect(isDigestBusy('loading')).toBe(true);
        expect(isDigestBusy('partial')).toBe(true);
        expect(isDigestBusy('ready')).toBe(false);
        expect(isDigestBusy('error')).toBe(false);
        expect(isDigestBusy('idle')).toBe(false);
    });
});
