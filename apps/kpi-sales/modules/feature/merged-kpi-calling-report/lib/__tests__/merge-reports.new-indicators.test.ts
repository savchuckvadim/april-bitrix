import { describe, expect, it } from 'vitest';
import { getMergedReportsExcelData } from '../merge-reports.util';
import { makeEventsRow, makeKpi } from './merge-reports.fixtures';

/*
 * Решение владельца 11.12.2026: новые показатели событий — «К исполнению»,
 * звонки по решению, «Просрочено (задачи)» и подколонки признаков и типа
 * клиента — попадают в объединённый отчёт, и в Excel тоже. Сводные «План» /
 * «Результативные» и обычные звонковые действия — нет (звонки там из
 * статистики звонков).
 */
describe('Excel объединённого отчёта — новые показатели', () => {
    const events = [
        makeEventsRow(10, 'Иван', 'Петров', [
            makeKpi('result_communication_plan', 'План', 9),
            makeKpi('call_done', 'Звонок', 8),
            makeKpi('result_communication_due', 'К исполнению', 7),
            makeKpi('call_in_progress_plan', 'План Звонок по решению', 3),
            makeKpi('call_in_progress_done', 'Звонок по решению', 2),
            makeKpi('presentation_done', 'Презентация', 4),
            makeKpi('presentation_done__tag__law_forum', 'Презентация в т. ч. Юрфорум', 2),
            makeKpi('call_done__tag__taken_to_work__ct__state', 'Звонок в т. ч. Взят в работу: бюджет', 1),
            makeKpi('tasks_overdue', 'Просрочено (задачи)', 5),
        ]),
    ];

    it('входят все новые колонки, сводные и обычный «Звонок» — нет', () => {
        const [row] = getMergedReportsExcelData(events, [], [], []);

        expect(row?.kpi.map(kpi => String(kpi.id))).toEqual([
            'result_communication_due',
            'call_in_progress_plan',
            'call_in_progress_done',
            'presentation_done',
            'presentation_done__tag__law_forum',
            'call_done__tag__taken_to_work__ct__state',
            'tasks_overdue',
        ]);
    });
});
