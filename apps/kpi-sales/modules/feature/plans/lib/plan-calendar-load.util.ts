import type { PlanCalendar } from '../model/plans-by-day.types';
import type { PlansByDayScope } from './api/plans-by-day-helper';
import { isPlanMonth } from './plan-limits.util';
import { plansErrorText } from './plans-error.util';
import {
    PLANS_BY_DAY_ERRORS,
    PLANS_BY_DAY_TEXT,
} from './plans-by-day.texts';

/** Счётчик запросов: пишется ответ только последнего начатого. */
export interface RequestSequence {
    /** Начать запрос: его номер; все прежние становятся устаревшими. */
    start: () => number;
    /** Запрос всё ещё последний — его ответ можно писать. */
    isCurrent: (id: number) => boolean;
}

export const createRequestSequence = (): RequestSequence => {
    let last = 0;
    return {
        start: () => {
            last += 1;
            return last;
        },
        isCurrent: id => id === last,
    };
};

/** Что спросить у ручки календаря. */
export interface PlanCalendarLoadRequest {
    scope: PlansByDayScope | null;
    /** Месяц YYYY-MM. */
    month: string;
    userIds: readonly number[];
    codes: readonly string[];
}

/** Запрос календаря месяца (ручка days/calendar). */
export type PlanCalendarFetch = (
    scope: PlansByDayScope,
    month: string,
    userIds: readonly number[],
    codes: readonly string[],
) => Promise<PlanCalendar>;

/** Куда загрузка пишет результат (сеттеры хука). */
export interface PlanCalendarLoadSink {
    setCalendar: (calendar: PlanCalendar | null) => void;
    setLoading: (loading: boolean) => void;
    setError: (error: string | null) => void;
}

/**
 * Календарь, если он за выбранный месяц; иначе null. Месяц сменили, а
 * новый ещё грузится или не загрузился — сетку прежнего не показываем:
 * правка с неё ушла бы в чужой месяц. Перечитывание того же месяца
 * (после правки) сетку не прячет.
 */
export const calendarForMonth = (
    calendar: PlanCalendar | null,
    month: string,
): PlanCalendar | null => (calendar?.month === month ? calendar : null);

/**
 * Загрузка календаря месяца. Каждая загрузка — новый запрос в sequence:
 * ответ прежнего (месяц сменили, пока он шёл) не пишется и «загружаем»
 * не снимает — иначе ответ за старый месяц, пришедший последним, затёр бы
 * новый. Нет сотрудников — загрузки нет («загружаем» снят, календарь
 * пуст). Нет сессии или месяц вне 2000–2100 годов — текст ошибки без
 * запроса.
 */
export const loadPlanCalendar = async (
    request: PlanCalendarLoadRequest,
    fetchCalendar: PlanCalendarFetch,
    sequence: RequestSequence,
    sink: PlanCalendarLoadSink,
): Promise<void> => {
    const id = sequence.start();
    if (!request.userIds.length) {
        sink.setCalendar(null);
        sink.setError(null);
        sink.setLoading(false);
        return;
    }
    if (!request.scope) {
        sink.setError(PLANS_BY_DAY_ERRORS.session);
        sink.setLoading(false);
        return;
    }
    if (!isPlanMonth(request.month)) {
        sink.setCalendar(null);
        sink.setError(PLANS_BY_DAY_TEXT.calendar.badMonth);
        sink.setLoading(false);
        return;
    }
    sink.setLoading(true);
    try {
        const calendar = await fetchCalendar(
            request.scope,
            request.month,
            request.userIds,
            request.codes,
        );
        if (!sequence.isCurrent(id)) return;
        sink.setCalendar(calendar);
        sink.setError(null);
    } catch (reason) {
        if (!sequence.isCurrent(id)) return;
        sink.setError(plansErrorText(reason, PLANS_BY_DAY_ERRORS.load));
    } finally {
        if (sequence.isCurrent(id)) sink.setLoading(false);
    }
};
