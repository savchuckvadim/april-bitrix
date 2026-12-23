import type { CalculationInfo } from '@/modules/shared/lib/calculation-info/calculation-info';
import type { ReportProvisional } from '@/modules/entities/report/model/types/report/report-provisional.type';
import type { ReportPartialPayload } from '../model/report-partial.types';

/** Непустая строка или null. */
const textOrNull = (value: unknown): string | null =>
    typeof value === 'string' && value !== '' ? value : null;

/**
 * Пометка предварительных цифр из промежуточного ответа: только корректные
 * поля (ответ сервера проверяется, а не принимается на веру).
 */
export const toReportProvisional = (
    payload: Pick<ReportPartialPayload, 'dataAsOf' | 'pending' | 'generatedAt'>,
): ReportProvisional => ({
    dataAsOf: textOrNull(payload.dataAsOf),
    pending: Array.isArray(payload.pending)
        ? payload.pending.filter(
              (code): code is string => typeof code === 'string' && code !== '',
          )
        : [],
    generatedAt: textOrNull(payload.generatedAt),
});

/** Что из цифр событий текущего ключа уже на экране (state.report). */
export interface ShownReportVersion {
    /** Предварительные цифры; null — их нет. */
    provisional: ReportProvisional | null;
    /** Сведения о расчёте итога; у снимка браузера и пустого экрана — null. */
    calculation: CalculationInfo | null;
}

/** Время показанных цифр по часам сервера; null — сравнивать не с чем. */
const shownAt = (shown: ShownReportVersion): string | null =>
    shown.provisional
        ? shown.provisional.generatedAt
        : (shown.calculation?.generatedAt ?? null);

/**
 * Показать ли промежуточный ответ: он новее того, что на экране. Время —
 * сервера (generatedAt): у промежуточного — когда записан, у итога — когда
 * посчитан. Поэтому опоздавший промежуточный (ответ опроса после
 * WS-«готово») итог того же расчёта не перетирает, а повторный (опрос раз
 * в 2–7 с) не перерисовывает те же цифры. Снимок браузера и пустой экран
 * (новый ключ) заменяются всегда; промежуточный без времени не заменяет
 * то, что уже показано со временем.
 */
export const isPartialNewer = (
    shown: ShownReportVersion,
    partialAt: string | null,
): boolean => {
    const current = shownAt(shown);
    if (current === null) return true;
    if (partialAt === null) return false;
    const currentTime = Date.parse(current);
    const partialTime = Date.parse(partialAt);
    if (Number.isNaN(partialTime)) return false;
    return Number.isNaN(currentTime) || partialTime > currentTime;
};

/** Пришли те же предварительные цифры, что на экране (тот же момент записи). */
export const isSamePartial = (
    shown: ReportProvisional | null,
    next: ReportProvisional,
): boolean =>
    shown !== null &&
    shown.generatedAt !== null &&
    shown.generatedAt === next.generatedAt;
