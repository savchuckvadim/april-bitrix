/**
 * Почему не загрузился источник отчёта (события или звонки) по текущему
 * ключу:
 * - calculation — сервер вернул ошибку расчёта (конверт status 'error' или
 *   WS-событие ошибки). Бэк держит конверт ошибки в кэше (~2 мин), поэтому
 *   явный повтор уходит с forceRefresh;
 * - transport — HTTP 5xx, таймаут, обрыв сети (в том числе на POST
 *   поллинга), например при перезапуске бэка. Расчёт мог и не падать:
 *   повтор без forceRefresh, иначе выбросили бы готовый кэш закрытых
 *   месяцев (180 дней) и встали бы в очередь тяжёлым пересчётом.
 */
export const REPORT_LOAD_FAILURE_KIND = {
    calculation: 'calculation',
    transport: 'transport',
} as const;

export type ReportLoadFailureKind =
    (typeof REPORT_LOAD_FAILURE_KIND)[keyof typeof REPORT_LOAD_FAILURE_KIND];

/** Неудачный запрос источника по текущему ключу. */
export interface ReportLoadFailure {
    kind: ReportLoadFailureKind;
    /**
     * В сторе остались данные этого же ключа: упал «Пересчитать» уже
     * загруженного периода. Они валидны для периода — источник считается
     * готовым, ошибка видна только плашкой «Не удалось пересчитать».
     */
    keepsData: boolean;
}

/** Ошибка, после которой показать нечего (данных этого ключа нет). */
export const isBlockingFailure = (failure: ReportLoadFailure | null): boolean =>
    failure !== null && !failure.keepsData;

/** Явный повтор ключа нужен с forceRefresh (только после ошибки расчёта). */
export const failureNeedsForceRefresh = (
    failure: ReportLoadFailure | null,
): boolean => failure?.kind === REPORT_LOAD_FAILURE_KIND.calculation;
