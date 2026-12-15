import {
    KPI_DAY_STORE_ENABLE_TEXT,
    KPI_DAY_STORE_TEXT,
} from '../consts/kpi-day-store.const';
import type { KpiDayStoreSource, KpiDayStoreStatus } from '../model';

/**
 * Итог месяца для подтверждения перехода в «включено»: сверка за месяц
 * суммой по дням и предупреждения о днях без загрузки и с ошибкой.
 */

export interface KpiDayStoreMonthCheck {
    /** Дней, у которых есть итог сверки. */
    days: number;
    matched: number;
    matchedNonZero: number;
    mismatched: number;
    skipped: number;
}

export const monthCheck = (status: KpiDayStoreStatus): KpiDayStoreMonthCheck =>
    status.days.reduce<KpiDayStoreMonthCheck>(
        (sum, day) =>
            day.check
                ? {
                      days: sum.days + 1,
                      matched: sum.matched + day.check.matched,
                      matchedNonZero:
                          sum.matchedNonZero + day.check.matchedNonZero,
                      mismatched: sum.mismatched + day.check.mismatched,
                      skipped: sum.skipped + day.check.skipped,
                  }
                : sum,
        { days: 0, matched: 0, matchedNonZero: 0, mismatched: 0, skipped: 0 },
    );

/** Строка сверки месяца; сверки не было — пояснение. */
export const monthCheckText = (check: KpiDayStoreMonthCheck): string =>
    check.days === 0
        ? KPI_DAY_STORE_ENABLE_TEXT.noCheck
        : KPI_DAY_STORE_ENABLE_TEXT.checkLine(
              check.days,
              check.matched,
              check.matchedNonZero,
              check.mismatched,
              check.skipped,
          );

const sourceWarning = (
    title: string,
    source: KpiDayStoreSource | undefined,
): string[] =>
    source && (source.summary.missing > 0 || source.summary.error > 0)
        ? [
              KPI_DAY_STORE_ENABLE_TEXT.daysWarning(
                  title,
                  source.summary.missing,
                  source.summary.error,
              ),
          ]
        : [];

/** Предупреждения: расхождения сверки, дни «нет» и «ошибка» у записей и звонков. */
export const enableWarnings = (status: KpiDayStoreStatus): string[] => [
    ...(monthCheck(status).mismatched > 0
        ? [KPI_DAY_STORE_ENABLE_TEXT.mismatchWarning]
        : []),
    ...sourceWarning(KPI_DAY_STORE_TEXT.records, status),
    ...sourceWarning(KPI_DAY_STORE_TEXT.calls, status.calls),
];
