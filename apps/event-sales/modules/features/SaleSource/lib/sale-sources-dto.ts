/**
 * Поле `sale.sources` DTO отчёта (бэк: SaleDto.sources, 21.12.2026) —
 * ЛОКАЛЬНЫМ типом: orval-клиент `@workspace/nest-event-sales-api` ради
 * одного поля не перегенерирован (правило фронта: packages/** без нужды не
 * трогать). Отдельно от `report.tags`: признак с двумя ролями в признаках
 * значит признак события, здесь — источник продажи.
 */
export interface SaleSourcesDtoPart {
    /** Коды источников продажи (признаки каталога с типом «sale»). */
    sources?: string[];
}

/** Не отмечено ни одного — поля нет вовсе: старый бэк и пустой выбор неотличимы. */
export const toSaleSourcesDto = (
    codes: readonly string[],
): SaleSourcesDtoPart => (codes.length ? { sources: [...codes] } : {});
