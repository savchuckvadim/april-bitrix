import { describe, expect, it } from 'vitest';
import type { ReportCallingData } from '@/modules/entities/calling-statistics';
import type { ReportData } from '@/modules/entities/report';
import { buildKpiRatingDataset, buildMergedRatingDataset } from '../rating.util';

/*
 * Подколонки («в т. ч. <признак>», разрез по типу клиента) — детализация
 * своей базы: в рейтинги (событий и объединённый) и конверсии не идут.
 * «Просрочено (задачи)» — обычный показатель: идёт в оба.
 */

const kpiRow = (id: number, counts: Record<string, number>): ReportData =>
    ({
        id,
        user: { ID: id, NAME: `Сотрудник ${id}`, LAST_NAME: 'Тестов' },
        userName: `Сотрудник ${id}`,
        kpi: Object.entries(counts).map(([innerCode, count]) => ({
            id: innerCode,
            action: { innerCode, name: innerCode },
            count,
        })),
    }) as unknown as ReportData;

const COUNTS = {
    call_done: 10,
    call_done__tag__taken_to_work: 4,
    call_done__tag__taken_to_work__ct__state: 1,
    presentation_done: 3,
    presentation_done__ct__commerc: 2,
    tasks_overdue: 5,
};

describe('рейтинги и подколонки', () => {
    it('рейтинг событий: подколонок нет ни в показателях, ни в значениях', () => {
        const dataset = buildKpiRatingDataset([kpiRow(1, COUNTS), kpiRow(2, COUNTS)]);
        expect(dataset.actions.map(action => action.code)).toEqual([
            'call_done',
            'presentation_done',
            'tasks_overdue',
        ]);
        expect(dataset.rows[0]?.values).toEqual({
            call_done: 10,
            presentation_done: 3,
            tasks_overdue: 5,
        });
    });

    it('колонки «Взято в работу» и «На решение» в рейтинги не идут', () => {
        const counts = {
            call_done: 10,
            taken_to_work: 3,
            taken_to_work__ct__state: 1,
            sent_to_decision: 2,
        };
        expect(
            buildKpiRatingDataset([kpiRow(1, counts)]).actions.map(action => action.code),
        ).toEqual(['call_done']);
        expect(
            buildMergedRatingDataset([kpiRow(1, counts)], [] as ReportCallingData[]).actions.map(
                action => action.code,
            ),
        ).toEqual([]);
    });

    it('объединённый рейтинг: подколонок нет, «Просрочено (задачи)» есть', () => {
        const dataset = buildMergedRatingDataset([kpiRow(1, COUNTS)], [] as ReportCallingData[]);
        // Порядок — как в объединённой таблице: просрочки перед презентациями.
        expect(dataset.actions.map(action => action.code)).toEqual([
            'tasks_overdue',
            'presentation_done',
        ]);
    });
});
