import { describe, expect, it } from 'vitest';
import type { SalesDepartment } from '@/modules/entities/department/model';
import type { ReportData } from '@/modules/entities/report/model/types/report/report-type';
import { splitTmcRows } from '../tmc-rows.util';

const row = (id: number) => ({ id, user: { ID: id } }) as unknown as ReportData;

const departments = [
    {
        groups: [
            { ID: '21', NAME: 'Группа 1', USERS: [{ ID: '35' }] },
            { ID: '51', NAME: 'ТМЦ', USERS: [{ ID: '611' }] },
        ],
    },
] as unknown as SalesDepartment[];

describe('splitTmcRows', () => {
    it('строки ТМЦ уходят из итога отдела', () => {
        const manager = row(35);
        const telemarketer = row(611);
        expect(splitTmcRows([manager, telemarketer], departments)).toEqual({
            sales: [manager],
            tmc: [telemarketer],
        });
    });

    it('в отчёте только ТМЦ или его нет — итог один, как раньше', () => {
        expect(splitTmcRows([row(611)], departments)).toBeNull();
        expect(splitTmcRows([row(35)], departments)).toBeNull();
        expect(splitTmcRows([row(35)], [])).toBeNull();
    });
});
