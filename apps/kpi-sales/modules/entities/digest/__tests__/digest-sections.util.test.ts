import { describe, expect, it } from 'vitest';
import {
    digestSectionsOf,
    hasPendingSections,
    isOlderDigest,
    mergeDigestPartial,
    settleDigestSections,
} from '../lib/digest-sections.util';
import { buildDigestAverages, buildDigestRows } from '../lib/digest-metrics.util';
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
        expect(merged.tasksMeta).toEqual(shown.tasksMeta);
        expect(merged.presentations).toEqual(presentationsOf(2));
        expect(merged.sections).toEqual({ tasks: 'ready', presentations: 'ready' });
    });

    it('сводка «Ø все» остаётся прежней целиком, пока задачи нового ответа считаются', () => {
        // Показан итог: 15 человек, «состоялось» 30 → «Ø все» = 2.
        const shown = digestReport({ done: 15, usersCount: 15 });
        // «Пересчитать»: состав вырос, суммы новые, делителя ещё нет.
        const base = partialAfterBase({ done: 18, generatedAt: '2026-12-23T09:05:00.000Z' });
        const next = { ...base, summary: { ...base.summary, callsUsersCount: 4 } };

        const merged = mergeDigestPartial(shown, next);
        const averages = buildDigestAverages(
            buildDigestRows(merged.employees),
            [],
            merged.summary,
            merged.sections?.tasks === 'pending',
        );

        // Не 36 / 15 = 2,4 — такого числа нет ни в прежнем, ни в новом итоге.
        expect(averages.allPending).toBe(false);
        expect(averages.all?.done).toBe(2);
        expect(merged.summary.totals).toEqual(shown.summary.totals);
        expect(merged.summary.usersCount).toBe(15);
        expect(merged.summary.tasks).toEqual(shown.summary.tasks);
        // Звонки — основа нового ответа, у них свой делитель.
        expect(merged.summary.callsUsersCount).toBe(4);
        // Строки сотрудников — новые.
        expect(merged.employees[0]!.done.total).toBe(18);
    });

    it('обрезка и предупреждения оставленных разделов не пропадают', () => {
        const shown = {
            ...digestReport({ sales: 2 }),
            presentations: { ...presentationsOf(2), truncated: true },
            truncated: true,
            warnings: ['основа', 'история задач обрезана', 'нет воронки презентаций'],
        };
        const next = { ...partialAfterBase(), warnings: ['основа', 'новая основа'] };

        const merged = mergeDigestPartial(shown, next);

        expect(merged.truncated).toBe(true);
        expect(merged.warnings).toEqual([
            'основа',
            'новая основа',
            'история задач обрезана',
            'нет воронки презентаций',
        ]);
    });

    it('обрезка прежней основы не переносится — только оставленных презентаций', () => {
        // Прежний итог обрезан по записям дня, презентации полные.
        const shown = { ...digestReport({ sales: 2 }), truncated: true };
        const merged = mergeDigestPartial(shown, partialAfterTasks({ tasksNow: 7 }));
        expect(merged.presentations).toEqual(presentationsOf(2));
        expect(merged.truncated).toBe(false);
    });

    it('раздел, которого для ключа ещё не было, остаётся pending', () => {
        const shown = partialAfterBase();
        const next = partialAfterTasks({ generatedAt: '2026-12-23T09:00:20.000Z' });

        const merged = mergeDigestPartial(shown, next);

        expect(merged).toBe(next);
        expect(merged.sections).toEqual({ tasks: 'ready', presentations: 'pending' });
        expect(merged.presentations).toBeNull();
    });

    it('off у показанного остаётся, сбой при пересчёте снова «загружается»', () => {
        const shown = digestReport({
            tasksNow: null,
            sales: null,
            sections: { tasks: 'off', presentations: 'failed' },
        });
        const merged = mergeDigestPartial(shown, partialAfterBase());
        expect(merged.sections).toEqual({ tasks: 'off', presentations: 'pending' });
        expect(merged.presentations).toBeNull();
    });

    it('сбой задач у показанного — при пересчёте задачи «загружаются», «Ø все» — «…»', () => {
        const shown = digestReport({
            tasksNow: null,
            sections: { tasks: 'failed', presentations: 'ready' },
        });
        const next = partialAfterBase({ generatedAt: '2026-12-23T09:05:00.000Z' });

        const merged = mergeDigestPartial(shown, next);
        const averages = buildDigestAverages(
            buildDigestRows(merged.employees),
            [],
            merged.summary,
            merged.sections?.tasks === 'pending',
        );

        expect(merged.sections).toEqual({ tasks: 'pending', presentations: 'ready' });
        expect(merged.summary).toEqual(next.summary);
        expect(averages.allPending).toBe(true);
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

    it('время сборки — нового ответа, «Данные на» — не свежее оставленных разделов', () => {
        const shown = digestReport({ dataAsOf: '2026-12-23T08:00:00.000Z' });
        const next = partialAfterBase({
            generatedAt: '2026-12-23T09:05:00.000Z',
            dataAsOf: '2026-12-23T09:00:00.000Z',
        });
        const merged = mergeDigestPartial(shown, next);
        expect(merged.generatedAt).toBe(next.generatedAt);
        expect(merged.dataAsOf).toBe('2026-12-23T08:00:00.000Z');
    });

    it('«Данные на»: новая основа старше — её время', () => {
        const shown = digestReport({
            generatedAt: '2026-12-23T09:00:00.000Z',
            dataAsOf: '2026-12-23T08:50:00.000Z',
        });
        const next = partialAfterBase({
            generatedAt: '2026-12-23T09:05:00.000Z',
            dataAsOf: '2026-12-23T08:40:00.000Z',
        });
        expect(mergeDigestPartial(shown, next).dataAsOf).toBe('2026-12-23T08:40:00.000Z');
    });

    it('«Пересчитать»: у нового подписи нет — остаётся подпись оставленных разделов', () => {
        const shown = digestReport({ dataAsOf: '2026-12-23T08:50:00.000Z' });
        const next = partialAfterBase({ generatedAt: '2026-12-23T09:05:00.000Z', dataAsOf: null });
        expect(mergeDigestPartial(shown, next).dataAsOf).toBe('2026-12-23T08:50:00.000Z');
    });

    it('показанный посчитан заново (без подписи) — момент оставленного = его сборка', () => {
        const shown = digestReport({ generatedAt: '2026-12-23T09:00:00.000Z', dataAsOf: null });
        const next = partialAfterBase({
            generatedAt: '2026-12-23T09:05:00.000Z',
            dataAsOf: '2026-12-23T09:04:00.000Z',
        });
        expect(mergeDigestPartial(shown, next).dataAsOf).toBe('2026-12-23T09:00:00.000Z');
    });

    it('без живого фона (подписи нет ни у кого) — подписи нет и после слияния', () => {
        const shown = digestReport({ generatedAt: '2026-12-23T09:00:00.000Z', dataAsOf: null });
        const next = partialAfterBase({ generatedAt: '2026-12-23T09:05:00.000Z', dataAsOf: null });
        expect(mergeDigestPartial(shown, next).dataAsOf).toBeNull();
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
