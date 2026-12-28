import { describe, expect, it } from 'vitest';
import type { RTableRow } from '@workspace/april-ui';
import type { AirtimeReport } from '@/modules/entities/airtime/model';
import type { TeamAirtimeStatus } from '@/modules/entities/airtime/model/airtime.selectors';
import { withPlanTableColumns } from '@/modules/feature/plans/lib/plan-columns-table.util';
import {
    achievementByUser,
    planColumnSpecs,
} from '@/modules/feature/plans/lib/plan-columns.util';
import {
    achievementRow,
    INDICATORS,
} from '@/modules/feature/plans/lib/__tests__/plan-columns.fixtures';
import { defaultIndicatorLabeler } from '@/modules/shared/lib/indicator-labels';
import { withExcelAirtimeColumn } from '@/modules/feature/download/lib/excel-airtime-column.util';
import {
    AIRTIME_COLUMN_TEXT,
    buildAirtimeColumnData,
    insertAfterCallings,
    withAirtimeCsvColumn,
    withAirtimeTableColumn,
    withAirtimeTotalColumn,
} from '../airtime-column.util';

/*
 * Эфирное время колонкой объединённого отчёта: сразу после звонков, на
 * экране «1:30», в файлах — минуты; пока данных нет — «…» или «—», не ноль.
 */

const REPORT = {
    users: [
        { user: { ID: '7' }, airtimeSeconds: 5400 },
        { user: { ID: '8' }, airtimeSeconds: 610 },
    ],
} as unknown as AirtimeReport;

const data = (status: TeamAirtimeStatus = 'ready') =>
    buildAirtimeColumnData(status, REPORT);

const row = (id: number): RTableRow => ({
    id,
    name: `Сотрудник ${id}`,
    actions: [
        { name: 'Наборов номера', value: 40, code: 'all' },
        { name: 'Звонки > 30 сек', value: 25, code: '30' },
        { name: 'Просрочено (задачи)', value: 3, code: 'tasks_overdue' },
    ],
});

const airtimeOf = (rows: readonly RTableRow[]) =>
    rows[0]?.actions.find(action => action.code === 'airtimeSeconds');

describe('колонка эфирного времени', () => {
    it('стоит после звонков, перед событиями; прочие колонки на месте', () => {
        const [first] = withAirtimeTableColumn([row(7)], data());
        expect(first?.actions.map(action => action.code)).toEqual([
            'all',
            '30',
            'airtimeSeconds',
            'tasks_overdue',
        ]);
    });

    it('звонков среди выбранных колонок нет — колонка первая', () => {
        expect(insertAfterCallings(['call_done'], code => code, 'x')).toEqual([
            'x',
            'call_done',
        ]);
    });

    it('в ячейке минуты, на экране — часы и минуты; звонков не было — 0:00', () => {
        expect(airtimeOf(withAirtimeTableColumn([row(7)], data()))).toMatchObject({
            value: 90,
            display: '1:30',
        });
        expect(airtimeOf(withAirtimeTableColumn([row(99)], data()))).toMatchObject({
            value: 0,
            display: '0:00',
        });
    });

    it.each([
        ['idle', AIRTIME_COLUMN_TEXT.pending],
        ['pending', AIRTIME_COLUMN_TEXT.pending],
        ['failed', AIRTIME_COLUMN_TEXT.failed],
    ] as const)('данных нет (%s) — не ноль, а пояснение', (status, text) => {
        expect(
            airtimeOf(withAirtimeTableColumn([row(7)], data(status))),
        ).toMatchObject({ display: text.display, tooltip: text.hint });
    });

    it('итог — сумма минут сотрудников таблицы, повторы не удваивают', () => {
        const total = withAirtimeTotalColumn(row(7).actions, [7, 8, 8, 99], data());
        expect(total[2]).toMatchObject({ value: 100, display: '1:40' });
    });

    it('план эфирного времени встаёт слева и тоже «1:30»', () => {
        const [first] = withPlanTableColumns(
            withAirtimeTableColumn([row(7)], data()),
            planColumnSpecs(INDICATORS, []),
            achievementByUser([achievementRow(7, { airtime_minutes: 90 })]),
            defaultIndicatorLabeler,
        );
        const codes = first?.actions.map(action => action.code) ?? [];
        const at = codes.indexOf('plan:airtime_minutes');
        expect(codes[at + 1]).toBe('airtimeSeconds');
        expect(first?.actions[at]).toMatchObject({
            name: 'План: Эфирное время',
            value: 90,
            display: '1:30',
        });
    });
});

describe('эфирное время в файлах', () => {
    const excelRow = {
        id: 7,
        userName: 'Сотрудник 7',
        kpi: [
            { id: '30', action: 'Звонки > 30 сек', count: 25 },
            { id: 'tasks_overdue', action: 'Просрочено (задачи)', count: 3 },
        ],
    };

    it('Excel и CSV — минуты числом, единица в названии', () => {
        expect(withExcelAirtimeColumn([excelRow], data())[0]?.kpi[1]).toEqual({
            id: 'airtimeSeconds',
            action: 'Эфирное время, мин',
            count: 90,
        });
        expect(airtimeOf(withAirtimeCsvColumn([row(7)], data()))).toMatchObject({
            name: 'Эфирное время, мин',
            value: 90,
        });
    });

    it('данные не готовы — колонки в файле нет, нулей тоже', () => {
        expect(withExcelAirtimeColumn([excelRow], data('pending'))).toEqual([excelRow]);
        expect(withAirtimeCsvColumn([row(7)], data('failed'))).toEqual([row(7)]);
    });
});
