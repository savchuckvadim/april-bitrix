/**
 * Вид таблиц KPI-отчёта: личные настройки сотрудника (блоб UI-настроек) —
 * вид шапки, свои иконки показателей и подсвеченные колонки. Колонка
 * задаётся ключом как у своих названий: `ev:<код события>`, `call:<бакет>`,
 * `plan:<код плана>` (shared/lib/indicator-labels).
 */

/** Вид шапки: полные названия (как раньше), короткие названия или иконки. */
export const REPORT_TABLE_HEADER_MODE = {
    full: 'full',
    short: 'short',
    icons: 'icons',
} as const;

export type ReportTableHeaderMode =
    (typeof REPORT_TABLE_HEADER_MODE)[keyof typeof REPORT_TABLE_HEADER_MODE];

export const REPORT_TABLE_HEADER_MODES: readonly ReportTableHeaderMode[] =
    Object.values(REPORT_TABLE_HEADER_MODE);

/** Коды иконок показателей — небольшой набор на выбор (lucide-иконки — в ui). */
export const REPORT_COLUMN_ICON_CODES = [
    'scheduled',
    'target',
    'call',
    'presentation',
    'document',
    'sale',
    'supply',
    'due',
    'expired',
    'pound',
    'notHeld',
    'fail',
    'site',
    'communications',
    'tasks',
    'duration',
    'tag',
    'budget',
    'commerce',
    'other',
    'unset',
] as const;

export type ReportColumnIconCode = (typeof REPORT_COLUMN_ICON_CODES)[number];

export const isReportColumnIconCode = (
    value: unknown,
): value is ReportColumnIconCode =>
    typeof value === 'string' &&
    (REPORT_COLUMN_ICON_CODES as readonly string[]).includes(value);

/** Личные настройки вида таблиц отчёта. */
export interface ReportTableViewSettings {
    headerMode: ReportTableHeaderMode;
    /** Своя иконка колонки по её ключу; нет — иконка по типу показателя. */
    icons: Readonly<Record<string, ReportColumnIconCode>>;
    /** Ключи подсвеченных колонок (заливка лёгким фоном). */
    filled: readonly string[];
}

/** По умолчанию — как было: полные названия, своих иконок и заливки нет. */
export const REPORT_TABLE_VIEW_DEFAULTS: ReportTableViewSettings = {
    headerMode: REPORT_TABLE_HEADER_MODE.full,
    icons: {},
    filled: [],
};

/** Пределы блоба: колонок с иконкой, подсвеченных колонок, длина ключа. */
export const REPORT_TABLE_VIEW_LIMITS = {
    icons: 200,
    filled: 200,
    keyLength: 160,
} as const;

/** Ключ колонки: `ev:` / `call:` / `plan:` и код. */
export const REPORT_TABLE_COLUMN_KEY_PATTERN =
    /^(ev|call|plan):[A-Za-z0-9_.:-]+$/;

/**
 * Заливка колонки — лёгкий тёплый тон (токен темы warning), отличный от
 * голубой подсветки колонок планов; в тёмной теме текст читается. У шапки
 * фон непрозрачный — смесь тона с фоном таблицы: под закреплённой шапкой
 * проходят строки. Заливка заменяет плановый фон колонки плана.
 */
export const REPORT_COLUMN_FILL_CELL_CLASS = 'bg-warning/10';
export const REPORT_COLUMN_FILL_HEADER_CLASS =
    'bg-[color-mix(in_srgb,var(--warning)_15%,var(--popover))]';

/** Размер иконки в шапке таблицы. */
export const REPORT_COLUMN_ICON_CLASS = 'inline-block size-4 align-middle';
