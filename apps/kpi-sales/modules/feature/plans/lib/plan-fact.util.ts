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
 * pending) → факт null, «—»: ноль показал бы «0 %» на месте загрузки.
 */
import type { ReportData } from '@/modules/entities/report';
import type { ReportCallingData } from '@/modules/entities/calling-statistics';
import type { AirtimeReport } from '@/modules/entities/airtime/model';
import type { FinanceClosedEmployee } from '@/modules/entities/finance';
import type { PlanFactSource, PlanIndicatorMeta } from '../model';

export interface PlanFactSources {
    report: ReportData[];
    callings: ReportCallingData[];
    airtime: AirtimeReport | null;
    financeEmployees: FinanceClosedEmployee[];
    /**
     * Источники, чьих данных по действующему фильтру ещё нет: факт их
     * показателей неизвестен (null). Не задано — все готовы (Excel: выгрузка
     * доступна только с загруженными данными).
     */
    pending?: ReadonlySet<PlanFactSource>;
}

/** Готовность источников фактов из стора (события и звонки отчёта). */
export interface PlanFactReadiness {
    kpi: boolean;
    calling: boolean;
}

/**
 * Источники фактов, которые ещё не готовы. Эфирное время и финансы живут
 * своими запросами и здесь не учитываются.
 */
export const pendingPlanFactSources = (
    readiness: PlanFactReadiness,
): ReadonlySet<PlanFactSource> => {
    const pending = new Set<PlanFactSource>();
    if (!readiness.kpi) pending.add('kpi');
    if (!readiness.calling) pending.add('calling');
    return pending;
};

/** Секунды → минуты (округление до целых). */
const secondsToMinutes = (seconds: number): number => Math.round(seconds / 60);

/** Факт одного показателя одного сотрудника; null — источник не готов. */
export const planFact = (
    sources: PlanFactSources,
    indicator: PlanIndicatorMeta,
    userId: number,
): number | null => {
    if (sources.pending?.has(indicator.factSource)) return null;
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
