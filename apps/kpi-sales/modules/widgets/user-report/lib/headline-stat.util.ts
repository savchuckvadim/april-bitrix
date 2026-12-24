import { EReportType } from '@/modules/feature/report-widget-type/consts/report-type.consts';
import type { ReportData } from '@/modules/entities/report';

export interface HeadlineStat {
    label: string;
    /**
     * Число; null — ещё не посчитано (события команды считаются, не
     * загрузились или эта колонка в предварительных цифрах ещё считается):
     * на плитке «—», не ноль.
     */
    value: number | null;
}

/**
 * События команды для заглавного показателя: строки отчёта и колонки,
 * которые в предварительных цифрах ещё считаются.
 */
export interface HeadlineTeamEvents {
    report: ReportData[];
    pending: readonly string[];
}

/** Код показателя «Результативные» в отчёте по событиям. */
const RESULT_COMMUNICATION_CODE = 'result_communication_done';

/** Счётчики звонков менеджера из эфирного времени (для merged/callings). */
export interface HeadlineAirtime {
    outgoingCount: number;
    callsCount: number;
}

/**
 * Берётся ли заглавный показатель из командного отчёта по событиям. Тогда
 * странице сотрудника нужны события, с какой бы вкладки на неё ни пришли.
 */
export const headlineUsesTeamReport = (reportType: EReportType): boolean =>
    reportType !== EReportType.MERGED && reportType !== EReportType.CALLINGS;

/**
 * «Заглавный» показатель статистики вместо «Всего событий»:
 * — merged → исходящие звонки (эфирное время),
 * — callings → всего звонков,
 * — иначе (события/все) → результативные коммуникации (result_communication_done)
 *   из командного KPI-отчёта по пользователю; teamEvents null (отчёт ещё
 *   считается или не загрузился) или колонка ещё считается — null, а не 0.
 */
export const pickHeadlineStat = (
    reportType: EReportType,
    teamEvents: HeadlineTeamEvents | null,
    userId: number,
    airtime: HeadlineAirtime | null,
): HeadlineStat => {
    if (reportType === EReportType.MERGED) {
        return {
            label: 'Исходящие звонки',
            value: airtime?.outgoingCount ?? 0,
        };
    }
    if (reportType === EReportType.CALLINGS) {
        return { label: 'Звонков', value: airtime?.callsCount ?? 0 };
    }

    const label = 'Результативные';
    if (
        teamEvents === null ||
        teamEvents.pending.includes(RESULT_COMMUNICATION_CODE)
    ) {
        return { label, value: null };
    }
    const userRow = teamEvents.report.find(
        row => Number(row.user.ID) === userId,
    );
    const value =
        userRow?.kpi.find(
            kpi => kpi.action.innerCode === RESULT_COMMUNICATION_CODE,
        )?.count ?? 0;
    return { label, value };
};
