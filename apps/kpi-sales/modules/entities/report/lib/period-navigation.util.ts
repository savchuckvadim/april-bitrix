import { addDays, differenceInCalendarDays, isAfter, startOfDay } from 'date-fns';
import {
    EReportDateMode,
    type ReportPeriod,
} from '../model/types/report/report-type';
import {
    isQuickPeriodMode,
    parseAnchor,
    periodAnchor,
    quickPeriodDates,
    shiftQuickPeriod,
    toIsoDay,
    type QuickPeriodStep,
} from './quick-period.util';

/**
 * Два периода отчёта (решение владельца 15.12):
 * - период ФИЛЬТРА — «что открывать по умолчанию»: режим «День / Неделя /
 *   Месяц» (всегда текущий день, неделя, месяц) или «Диапазон» с датами.
 *   Его сохраняет «Сохранить фильтр» и открывает вход в отчёт;
 * - ПОКАЗАННЫЙ период — то, что на экране: период фильтра или пролистанный
 *   стрелками в шапке от него. Пролистанное живёт до перезагрузки отчёта.
 * Режим у обоих один: стрелки его не меняют.
 */

/** Период для расчётов навигации: режим, даты и опорная дата, если есть. */
type PeriodLike = Pick<ReportPeriod, 'mode' | 'anchor'> & {
    from: string;
    to: string;
};

/**
 * Период фильтра на сегодня: день / неделя / месяц — текущий (даты из
 * фильтра не берутся: вкладка могла быть открыта со вчера), «Диапазон» —
 * его даты. Опорной даты у периода фильтра нет.
 */
export const resolveFilterPeriod = (
    filter: PeriodLike,
    today: Date,
): ReportPeriod =>
    isQuickPeriodMode(filter.mode)
        ? { mode: filter.mode, ...quickPeriodDates(filter.mode, today) }
        : { mode: filter.mode, from: filter.from, to: filter.to };

/**
 * Показан не период фильтра: пролистали стрелками (или вкладка открыта с
 * прошлого дня, а «текущий» уже другой). Тогда в шапке — «К текущему», в
 * панели фильтров — подсказка «Сейчас открыт: …».
 */
export const isShownPeriodShifted = (
    shown: PeriodLike,
    filter: PeriodLike,
    today: Date,
): boolean => {
    const own = resolveFilterPeriod(filter, today);
    return (
        shown.mode !== own.mode || shown.from !== own.from || shown.to !== own.to
    );
};

/**
 * Диапазон, сдвинутый на свою длину (в днях, включая оба конца): назад —
 * вплотную перед ним, вперёд — вплотную после. Вперёд, если новый период
 * начался бы позже сегодня, — null (стрелка неактивна); даты не
 * распознаны — null.
 */
export const shiftRangePeriod = (
    period: { from: string; to: string },
    step: QuickPeriodStep,
    today: Date,
): ReportPeriod | null => {
    const from = parseAnchor(period.from);
    const to = parseAnchor(period.to);
    if (!from || !to || isAfter(from, to)) return null;
    const length = differenceInCalendarDays(to, from) + 1;
    const nextFrom = addDays(from, step * length);
    if (step > 0 && isAfter(nextFrom, startOfDay(today))) return null;
    return {
        mode: EReportDateMode.RANGE,
        from: toIsoDay(nextFrom),
        to: toIsoDay(addDays(to, step * length)),
    };
};

/**
 * Соседний период показанного (стрелки в шапке): день / неделя / месяц —
 * на один такой период, «Диапазон» — на свою длину. Вперёд за сегодня —
 * null.
 */
export const shiftShownPeriod = (
    shown: PeriodLike,
    step: QuickPeriodStep,
    today: Date,
): ReportPeriod | null =>
    isQuickPeriodMode(shown.mode)
        ? shiftQuickPeriod(shown.mode, periodAnchor(shown, today), step, today)
        : shiftRangePeriod(shown, step, today);

/** Стрелка в эту сторону активна: соседний период есть. */
export const canShiftShownPeriod = (
    shown: PeriodLike,
    step: QuickPeriodStep,
    today: Date,
): boolean => shiftShownPeriod(shown, step, today) !== null;
