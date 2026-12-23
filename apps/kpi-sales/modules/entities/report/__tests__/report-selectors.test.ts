import { describe, expect, it } from 'vitest';
import type { RootState } from '@/modules/app/model/store';
import { selectCountedReportRows } from '../model/report.selectors';
import type { ReportProvisional } from '../model/types/report/report-provisional.type';
import type { ReportData } from '../model/types/report/report-type';

/*
 * Строки для конверсий и наград: колонка, которая ещё считается (у сервера
 * в промежуточном ответе — 0-заглушка), в расчёты не идёт.
 */

const rows = [
    {
        id: 1,
        user: { ID: 1 },
        kpi: [
            { id: 1, action: { innerCode: 'call_done', name: 'Звонок' }, count: 4 },
            {
                id: 2,
                action: { innerCode: 'tasks_overdue', name: 'Просрочено (задачи)' },
                count: 0,
            },
        ],
    },
] as unknown as ReportData[];

const stateWith = (provisional: ReportProvisional | null): RootState =>
    ({ report: { report: rows, provisional } }) as unknown as RootState;

describe('selectCountedReportRows', () => {
    it('предварительные цифры: колонки, которые ещё считаются, в расчёты не идут', () => {
        const counted = selectCountedReportRows(
            stateWith({ dataAsOf: null, pending: ['tasks_overdue'], generatedAt: null }),
        );
        expect(counted[0]?.kpi.map(kpi => kpi.action.innerCode)).toEqual([
            'call_done',
        ]);
    });

    it('итог — те же строки стора', () => {
        expect(selectCountedReportRows(stateWith(null))).toBe(rows);
    });
});
