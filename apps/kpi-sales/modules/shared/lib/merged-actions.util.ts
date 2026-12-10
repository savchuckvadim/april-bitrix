import { isKpiBreakdownCode } from './kpi-breakdown-codes.util';

/**
 * Состав объединённого отчёта (события + звонки): какие показатели событий
 * (KPI) в него входят. Не входят сводные «План» и «Результативные», все
 * «К исполнению», звонковые действия (включая отдельные колонки звонков по
 * решению) — звонки берутся из фактической статистики — и все подколонки
 * (детализация: «в т. ч. <признак>», разрез по типу клиента). Отбор ПО КОДУ показателя (innerCode), не по названию: название
 * портал переименовывает своими названиями, код — нет. Используется таблицей
 * объединённого отчёта, его Excel и рейтингами.
 *
 * Коды — строки, потому что shared не знает типов сущности отчёта; сверка с
 * `FilterInnerCode` — в entities/report (report-type.ts): чужой код здесь —
 * ошибка компиляции там.
 */

/**
 * Коды показателей «К исполнению»: сводный и по группам (звонок, заявка с
 * сайта, презентация). Бэк считает и отдаёт их только при включённой
 * настройке портала; одно место для всех, кто различает эти колонки.
 */
export const DUE_KPI_CODES = [
    'result_communication_due',
    'call_due',
    'site_due',
    'presentation_due',
] as const;

export type DueKpiCode = (typeof DUE_KPI_CODES)[number];

/**
 * Коды отдельных колонок звонков по решению («в т. ч.» к «Звонку»). Бэк
 * отдаёт их только при включённой настройке портала «Звонки по решению
 * отдельно».
 */
export const DECISION_CALL_KPI_CODES = [
    'call_in_progress_plan',
    'call_in_progress_done',
] as const;

/**
 * «Просрочено (задачи)»: задачи группы обзвона со сроком в периоде, закрытые
 * позже срока или не закрытые после него. Бэк отдаёт колонку последней
 * только при включённой настройке портала. Входит и в объединённый отчёт,
 * и в рейтинги — как «меньше — лучше» ({@link isLowerBetterKpiCode}).
 */
export const TASKS_OVERDUE_KPI_CODE = 'tasks_overdue';

/**
 * Показатели «меньше — лучше»: в рейтингах места по возрастанию, первое —
 * у наименьшего значения. Зеркало REPORT_LOWER_IS_BETTER_CODES бэка (листы
 * рейтингов в Excel).
 */
export const LOWER_IS_BETTER_KPI_CODES: ReadonlySet<string> = new Set([
    TASKS_OVERDUE_KPI_CODE,
]);

/** Показатель «меньше — лучше» (по коду колонки). */
export const isLowerBetterKpiCode = (code: string): boolean =>
    LOWER_IS_BETTER_KPI_CODES.has(code);

/** Коды показателей событий, которые в объединённый отчёт не входят. */
export const MERGED_EXCLUDED_KPI_CODES = [
    // Сводные: сумма звонка, заявки с сайта и презентации.
    'result_communication_plan',
    'result_communication_done',
    // «К исполнению»: сводная и по группам.
    ...DUE_KPI_CODES,
    // Звонковые действия — в объединённом отчёте звонки из статистики звонков.
    'call_plan',
    'call_done',
    'call_expired',
    'call_pound',
    'call_act_noresult_fail',
    // Звонки по решению отдельно — часть «Звонка» («в т. ч.»), как и он.
    ...DECISION_CALL_KPI_CODES,
] as const;

export type MergedExcludedKpiCode = (typeof MERGED_EXCLUDED_KPI_CODES)[number];

const MERGED_EXCLUDED_KPI_CODE_SET: ReadonlySet<string> = new Set(
    MERGED_EXCLUDED_KPI_CODES,
);

/**
 * Показатель событий с таким кодом входит в объединённый отчёт: не из
 * исключённых и не подколонка (детализация своей базовой колонки).
 */
export const isMergedKpiCode = (innerCode: string): boolean =>
    !MERGED_EXCLUDED_KPI_CODE_SET.has(innerCode) && !isKpiBreakdownCode(innerCode);
