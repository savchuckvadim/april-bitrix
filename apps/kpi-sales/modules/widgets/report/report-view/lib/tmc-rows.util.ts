import type { SalesDepartment } from '@/modules/entities/department/model';
import type { ReportData } from '@/modules/entities/report/model/types/report/report-type';

/** Группа телемаркетинга в структуре отдела продаж. */
const TMC_GROUP_NAME = /тмц/i;

export interface TmcSplit {
    /** Отдел без ТМЦ. */
    sales: ReportData[];
    tmc: ReportData[];
}

/**
 * Строки ТМЦ отдельно от отдела продаж — для итогов.
 *
 * Презентация по заявке ТМЦ записана дважды: менеджеру, который её провёл,
 * и сотруднику ТМЦ, который её добыл. В общем итоге она считалась бы за две.
 *
 * Делить нечего (ТМЦ в отчёте нет или кроме него никого) — null.
 */
export const splitTmcRows = (
    report: ReportData[],
    departments: SalesDepartment[],
): TmcSplit | null => {
    const tmcIds = new Set(
        departments
            .flatMap(department => department.groups)
            .filter(group => TMC_GROUP_NAME.test(group.NAME ?? ''))
            .flatMap(group => (group.USERS ?? []).map(user => Number(user.ID))),
    );
    const isTmc = (row: ReportData) =>
        tmcIds.has(Number(row.user?.ID ?? row.id));
    const tmc = report.filter(isTmc);
    if (!tmc.length || tmc.length === report.length) return null;
    return { sales: report.filter(row => !isTmc(row)), tmc };
};
