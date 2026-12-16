/** Параметры запроса событий или звонков отчёта. */
export interface ReportFlowFetchOptions {
    /** Повторный POST поллинга/WS: без прелоадера и дедуп-гейта. */
    poll?: boolean;
    /** Пересчитать, игнорируя кэш бэка. */
    forceRefresh?: boolean;
}

/**
 * forceRefresh запроса. Поллинг — без флага (он лишь читает конверт из
 * кэша). Явный повтор ключа, запрос по которому упал («Применить»,
 * «Повторить»), — с флагом: бэк держит конверт ошибки в кэше (~2 мин), и
 * без флага вернул бы ту же ошибку, не пересчитывая.
 */
export const resolveForceRefresh = (
    options: ReportFlowFetchOptions,
    isFailedKey: boolean,
): boolean | undefined => {
    if (options.poll) return undefined;
    if (options.forceRefresh || isFailedKey) return true;
    return options.forceRefresh;
};
