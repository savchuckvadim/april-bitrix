import { READY_PLANS_ENSURE_DELAY_MS } from './plans-by-day.consts';

/** Период готовых планов или KPI-отчёта (yyyy-MM-dd). */
export interface ReadyPlansPeriod {
    from: string;
    to: string;
}

/** KPI-отчёт: его период (report.date) и идёт ли сейчас расчёт. */
export interface ReadyPlansReportState extends ReadyPlansPeriod {
    isLoading: boolean;
}

/**
 * Когда дозапрашивать готовые планы периода. Ответ KPI-отчёта приносит
 * планы только за свой период (report.date), поэтому:
 * - период тот же и отчёт считается — null: ждём его ответа;
 * - период тот же, отчёт посчитан — пауза READY_PLANS_ENSURE_DELAY_MS
 *   (планы обычно уже пришли с отчётом; смена периода за паузу отменит
 *   лишний запрос);
 * - период другой (дайджест спрашивает «date|date») — 0, сразу: этих
 *   планов отчёт не принесёт, сколько его ни жди.
 */
export const readyPlansEnsureDelay = (
    period: ReadyPlansPeriod,
    report: ReadyPlansReportState,
): number | null => {
    const isReportPeriod =
        period.from === report.from && period.to === report.to;
    if (!isReportPeriod) return 0;
    return report.isLoading ? null : READY_PLANS_ENSURE_DELAY_MS;
};

/**
 * Запустить дозапрос run через delay (readyPlansEnsureDelay): 0 — сразу,
 * null — не сейчас (ждём отчёт), иначе — таймером. Отдаёт отмену таймера
 * для очистки эффекта; таймера нет — undefined.
 */
export const scheduleReadyPlansEnsure = (
    delay: number | null,
    run: () => void,
): (() => void) | undefined => {
    if (delay === null) return undefined;
    if (delay <= 0) {
        run();
        return undefined;
    }
    const timer = setTimeout(run, delay);
    return () => clearTimeout(timer);
};
