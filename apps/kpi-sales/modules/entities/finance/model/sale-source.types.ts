/**
 * Источник продажи закрытой сделки (бэк kpi-report-sales, 21.12.2026:
 * `ClosedSalesDealDto.saleSourceCodes` / `saleSourceNames`) — ЛОКАЛЬНЫМ
 * типом поверх orval: клиент `@workspace/nest-kpi-report-sales-api` ради
 * двух полей не перегенерирован (правило фронта: packages/** не трогать).
 * Необязательны: ответ бэка до выкладки и старый кэш их не несут.
 */
export interface FinanceSaleSourceFields {
    /** Коды источников из поля сделки «ОП Источник продажи», в порядке записи. */
    saleSourceCodes?: string[];
    /** Названия — той же длины и порядка; кода нет в каталоге — сам код. */
    saleSourceNames?: string[];
}

/** Строка сделки Excel-листа «Продажи» — `FinanceExcelDealRowDto.saleSourceNames`. */
export interface FinanceExcelSaleSourceFields {
    /** Названия источников продажи; в ячейке — через запятую. */
    saleSourceNames?: string[];
}
