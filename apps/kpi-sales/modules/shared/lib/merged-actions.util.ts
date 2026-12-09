/**
 * Состав объединённого отчёта (события + звонки): какие показатели событий
 * (KPI) в него входят. Не входят сводные «План» и «Результативные», все
 * «К исполнению» и звонковые действия — звонки берутся из фактической
 * статистики. Отбор ПО КОДУ показателя (innerCode), не по названию: название
 * портал переименовывает своими названиями, код — нет. Используется таблицей
 * объединённого отчёта, его Excel и рейтингами.
 *
 * Коды — строки, потому что shared не знает типов сущности отчёта; сверка с
 * `FilterInnerCode` — в entities/report (report-type.ts): чужой код здесь —
 * ошибка компиляции там.
 */
export const MERGED_EXCLUDED_KPI_CODES = [
    // Сводные: сумма звонка, заявки с сайта и презентации.
    'result_communication_plan',
    'result_communication_done',
    // «К исполнению»: сводная и по группам.
    'result_communication_due',
    'call_due',
    'site_due',
    'presentation_due',
    // Звонковые действия — в объединённом отчёте звонки из статистики звонков.
    'call_plan',
    'call_done',
    'call_expired',
    'call_pound',
    'call_act_noresult_fail',
] as const;

export type MergedExcludedKpiCode = (typeof MERGED_EXCLUDED_KPI_CODES)[number];

const MERGED_EXCLUDED_KPI_CODE_SET: ReadonlySet<string> = new Set(
    MERGED_EXCLUDED_KPI_CODES,
);

/** Показатель событий с таким кодом входит в объединённый отчёт. */
export const isMergedKpiCode = (innerCode: string): boolean =>
    !MERGED_EXCLUDED_KPI_CODE_SET.has(innerCode);
