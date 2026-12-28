/**
 * Извлечение ФАКТОВ плановых показателей из уже загруженных данных стора
 * (отдельных запросов не делаем):
 *  - kpi      → state.report.report (count по innerCode);
 *  - calling  → state.callingStatistics.items (count бакета длительности);
 *  - airtime  → state.airtime.team.data (airtimeSeconds → минуты);
 *  - finance  → state.finance.closed.report.employees (поле итогов).
 * Отсутствие сотрудника в источнике → факт 0 (сотрудники без сделок
 * не попадают в finance.employees). Identity: numeric Bitrix id
 * (kpi/callings user.ID — строка, finance assignedId — число).
 *
 * Источник ещё не готов (грузится, запрос запланирован или упал — см.
 * gaps) → факт null, «—»: ноль показал бы «0 %» на месте загрузки.
 */
import type { ReportData } from '@/modules/entities/report';
import type { ReportCallingData } from '@/modules/entities/calling-statistics';
import type { AirtimeReport } from '@/modules/entities/airtime/model';
import type { TeamAirtimeStatus } from '@/modules/entities/airtime/model/airtime.selectors';
import type { FinanceClosedEmployee } from '@/modules/entities/finance';
import type { ReportSourceStatus } from '@/modules/feature/report-flow/lib/report-source-status.util';
import type { PlanFactSource, PlanIndicatorMeta } from '../model';

/** Почему факта нет: данные источника грузятся или не загрузились. */
export type PlanFactGap = Exclude<ReportSourceStatus, 'ready'>;

export interface PlanFactSources {
    report: ReportData[];
    callings: ReportCallingData[];
    airtime: AirtimeReport | null;
    financeEmployees: FinanceClosedEmployee[];
    /**
     * Источники, чьих данных по действующему фильтру нет, и почему
     * (грузятся / не загрузились): факт их показателей неизвестен (null).
     * Не задано — все готовы (Excel: выгрузка доступна только с
     * загруженными данными).
     */
    gaps?: PlanFactGaps;
}

/** Источники без данных и причина. */
export type PlanFactGaps = Readonly<Partial<Record<PlanFactSource, PlanFactGap>>>;

/** Готовность источников фактов из стора (события и звонки отчёта). */
export interface PlanFactStatuses {
    kpi: ReportSourceStatus;
    calling: ReportSourceStatus;
    airtime?: TeamAirtimeStatus;
}

/**
 * Источники фактов без данных и причина. Эфирное время — своим запросом:
 * пробел, пока он идёт или упал; не спрашивали (idle) — как раньше. Финансы
 * здесь не учитываются.
 */
export const planFactGaps = (statuses: PlanFactStatuses): PlanFactGaps => {
    const gaps: Partial<Record<PlanFactSource, PlanFactGap>> = {};
    if (statuses.airtime === 'pending' || statuses.airtime === 'failed') {
        gaps.airtime = statuses.airtime;
    }
    if (statuses.kpi !== 'ready') gaps.kpi = statuses.kpi;
    if (statuses.calling !== 'ready') gaps.calling = statuses.calling;
    return gaps;
};

/** Причина, по которой у показателя нет факта; undefined — факт есть. */
export const planFactGap = (
    sources: PlanFactSources,
    indicator: Pick<PlanIndicatorMeta, 'factSource'>,
): PlanFactGap | undefined => sources.gaps?.[indicator.factSource];

/** Секунды → минуты (округление до целых). */
const secondsToMinutes = (seconds: number): number => Math.round(seconds / 60);

/** Факт одного показателя одного сотрудника; null — источник не готов. */
export const planFact = (
    sources: PlanFactSources,
    indicator: PlanIndicatorMeta,
    userId: number,
): number | null => {
    if (planFactGap(sources, indicator)) return null;
    switch (indicator.factSource) {
        case 'kpi': {
            const row = sources.report.find(
                item => Number(item.user.ID) === userId,
            );
            return (
                row?.kpi.find(
                    kpi => kpi.action.innerCode === indicator.factKey,
                )?.count ?? 0
            );
        }
        case 'calling': {
            const row = sources.callings.find(
                item => Number(item.user?.ID ?? item.userId) === userId,
            );
            return (
                row?.callings.find(
                    call => String(call.id) === indicator.factKey,
                )?.count ?? 0
            );
        }
        case 'airtime': {
            const row = sources.airtime?.users.find(
                item => Number(item.user.ID) === userId,
            );
            return row ? secondsToMinutes(row.airtimeSeconds) : 0;
        }
        case 'finance': {
            const employee = sources.financeEmployees.find(
                item => item.assignedId === userId,
            );
            if (!employee) return 0;
            const value = (employee as unknown as Record<string, unknown>)[
                indicator.factKey
            ];
            return typeof value === 'number' ? value : 0;
        }
    }
};
