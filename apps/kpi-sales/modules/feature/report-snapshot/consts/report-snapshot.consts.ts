/**
 * Что снимается: события отчёта, статистика звонков, дайджест дня. По одному
 * снимку на вид у пользователя портала.
 */
export const REPORT_SNAPSHOT_KINDS = ['report', 'calling', 'digest'] as const;

export type ReportSnapshotKind = (typeof REPORT_SNAPSHOT_KINDS)[number];

/** Имя записи в хранилище браузера (к нему добавляются вид и id пользователя). */
export const REPORT_SNAPSHOT_NAME = 'kpi-sales-snapshot';

/**
 * Версия формы снимка. Поменялась форма ответа отчёта, звонков или
 * дайджеста — поднять: старые снимки перестанут читаться и уберутся сами.
 */
export const REPORT_SNAPSHOT_VERSION = 1;

/** Снимок старше 7 суток не показывается. */
export const REPORT_SNAPSHOT_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;
