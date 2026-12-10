/**
 * Поле `report.tags` DTO отчёта (бэк: ReportDto.tags) — ЛОКАЛЬНЫМ типом:
 * orval-клиент `@workspace/nest-event-sales-api` ради одного поля не
 * перегенерирован (правило фронта: packages/** без нужды не трогать).
 */
export interface ReportTagsDtoPart {
    /** Коды признаков события из каталога портала. */
    tags?: string[];
}

/** Нет отмеченных — поля нет вовсе: старый бэк и пустой выбор неотличимы. */
export const toReportTagsDto = (tags: readonly string[]): ReportTagsDtoPart =>
    tags.length ? { tags: [...tags] } : {};
