import {
    endOfMonth,
    format,
    isValid,
    min,
    parse,
    parseISO,
    startOfMonth,
    subMonths,
} from 'date-fns';
import { KPI_DAY_STORE_TEXT } from '../consts/kpi-day-store.const';
import {
    KPI_DAY_STORE_JOBS_STATUS,
    KPI_DAY_STORE_MODE,
    type KpiDayStatus,
    type KpiDayStoreCheck,
    type KpiDayStoreDay,
    type KpiDayStoreJobsResult,
    type KpiDayStoreMode,
    type KpiDayStoreStatus,
} from '../model';

/**
 * Вид блока «Хранилище KPI»: периоды месяца и загрузки истории, строки
 * дней (записи и звонки рядом), подписи сверки и ответа «уже идёт».
 */

const ISO_DAY = 'yyyy-MM-dd';
const MONTH = 'yyyy-MM';

/** Текущий месяц (yyyy-MM). */
export const currentMonth = (today: Date): string => format(today, MONTH);

const parseMonth = (month: string): Date | null => {
    const parsed = parse(month, MONTH, new Date());
    return isValid(parsed) ? startOfMonth(parsed) : null;
};

/**
 * Дни месяца для состояния: с первого числа по последнее, у текущего —
 * по сегодня. Нераспознанный месяц — текущий.
 */
export const monthPeriod = (
    month: string,
    today: Date,
): { from: string; to: string } => {
    const start = parseMonth(month) ?? startOfMonth(today);
    return {
        from: format(start, ISO_DAY),
        to: format(min([endOfMonth(start), today]), ISO_DAY),
    };
};

/** Период загрузки истории: выбранный месяц и ещё depth − 1 месяцев до него. */
export const historyPeriod = (
    month: string,
    depth: number,
    today: Date,
): { from: string; to: string } => {
    const { from, to } = monthPeriod(month, today);
    const first = subMonths(parseISO(from), Math.max(0, depth - 1));
    return { from: format(first, ISO_DAY), to };
};

/** Режим из значения настройки; пусто и непонятное — выключено. */
export const resolveKpiDayStoreMode = (value: unknown): KpiDayStoreMode =>
    Object.values(KPI_DAY_STORE_MODE).find(mode => mode === value) ??
    KPI_DAY_STORE_MODE.off;

/** Строка таблицы: день, записи и звонки (null — сервер звонки не отдал). */
export interface KpiDayRowView {
    day: string;
    records: KpiDayStoreDay;
    calls: KpiDayStoreDay | null;
}

export const kpiDayRows = (status: KpiDayStoreStatus): KpiDayRowView[] => {
    const calls = new Map(
        (status.calls?.days ?? []).map(day => [day.day, day]),
    );
    return status.days.map(records => ({
        day: records.day,
        records,
        calls: calls.get(records.day) ?? null,
    }));
};

/** Тон бейджа состояния дня. */
export const kpiDayStatusTone = (
    status: KpiDayStatus,
): 'success' | 'destructive' | 'muted' => {
    if (status === 'ok') return 'success';
    return status === 'error' ? 'destructive' : 'muted';
};

/** Итог сверки дня числами; не сверяли — прочерк. */
export const checkText = (check: KpiDayStoreCheck | null): string =>
    check
        ? KPI_DAY_STORE_TEXT.checkLine(
              check.matched,
              check.matchedNonZero,
              check.mismatched,
              check.skipped,
          )
        : KPI_DAY_STORE_TEXT.noCheck;

/** Дата и время ISO коротко «15.12 03:10»; пусто — прочерк. */
export const shortDateTime = (iso: string | null): string => {
    if (!iso) return KPI_DAY_STORE_TEXT.closedNo;
    const parsed = parseISO(iso);
    return isValid(parsed)
        ? format(parsed, 'dd.MM HH:mm')
        : KPI_DAY_STORE_TEXT.closedNo;
};

/** День «yyyy-MM-dd» коротко «15.12». */
export const shortDay = (day: string): string => {
    const parsed = parseISO(day);
    return isValid(parsed) ? format(parsed, 'dd.MM') : day;
};

/** Ответ постановки загрузки для человека: «поставлено» или «уже идёт» и пояснение сервера. */
export const jobsResultText = (result: KpiDayStoreJobsResult): string => {
    const head =
        result.status === KPI_DAY_STORE_JOBS_STATUS.alreadyRunning
            ? KPI_DAY_STORE_TEXT.alreadyRunning
            : KPI_DAY_STORE_TEXT.queued;
    return result.message ? `${head}. ${result.message}` : head;
};
