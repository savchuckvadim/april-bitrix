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

export const isReportTableHeaderMode = (
    value: unknown,
): value is ReportTableHeaderMode =>
    typeof value === 'string' &&
    (REPORT_TABLE_HEADER_MODES as readonly string[]).includes(value);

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

/**
 * Действующий вид таблиц отчёта: личный выбор сотрудника, а где он ничего
 * не выбирал — вид портала по умолчанию (resolveReportTableView).
 */
export interface ReportTableViewSettings {
    headerMode: ReportTableHeaderMode;
    /** Группы колонок в шапке (строка групп над колонками). */
    groups: boolean;
    /** Своя иконка колонки по её ключу; нет — иконка по типу показателя. */
    icons: Readonly<Record<string, ReportColumnIconCode>>;
    /** Ключи подсвеченных колонок (заливка лёгким фоном). */
    filled: readonly string[];
}

/**
 * По умолчанию — как до 15.12: одна строка шапки, полные названия, своих
 * иконок и заливки нет.
 */
export const REPORT_TABLE_VIEW_DEFAULTS: ReportTableViewSettings = {
    headerMode: REPORT_TABLE_HEADER_MODE.full,
    groups: false,
    icons: {},
    filled: [],
};

/**
 * Вид таблиц портала по умолчанию (задаёт суперпользователь в «Настройках
 * отчёта»): действует у тех, кто не выбирал свой.
 */
export type ReportTablePortalDefaults = Pick<
    ReportTableViewSettings,
    'headerMode' | 'groups'
>;

/** Портал вид не задавал (или бэк его ещё не знает) — как до 15.12. */
export const REPORT_TABLE_PORTAL_DEFAULTS: ReportTablePortalDefaults = {
    headerMode: REPORT_TABLE_VIEW_DEFAULTS.headerMode,
    groups: REPORT_TABLE_VIEW_DEFAULTS.groups,
};

/**
 * Личные настройки вида таблиц (блоб UI-настроек). Шапка и группы: null —
 * «как у портала» (сотрудник не выбирал или вернул вид портала). Ключ шапки
 * — `header`: прежний `headerMode` писался и без выбора (по умолчанию
 * «полные»), поэтому из него берутся только короткие названия и иконки.
 */
export interface ReportTablePersonalSettings {
    header: ReportTableHeaderMode | null;
    groups: boolean | null;
    icons: Readonly<Record<string, ReportColumnIconCode>>;
    filled: readonly string[];
}

/** Сотрудник ничего не выбирал — вид портала, своих иконок и заливки нет. */
export const REPORT_TABLE_PERSONAL_DEFAULTS: ReportTablePersonalSettings = {
    header: null,
    groups: null,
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
