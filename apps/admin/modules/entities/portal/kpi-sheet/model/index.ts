/**
 * Запись KPI в Google-таблицу клиента (бэк admin: `admin/kpi-sheet/*`,
 * только SUPER_USER). Сгенерированный клиент ручек ещё не знает — типы
 * повторяют DTO бэка (libs/kpi-sheet/src/admin/dto) вручную.
 */

/** Ключ служебной учётной записи Google на сервере и маршрут к Google. */
export interface KpiSheetAccount {
    /** Файл ключа на сервере есть. */
    keyPresent: boolean;
    /** Адрес, которому клиент выдаёт права «Редактор»; ключа нет — null. */
    serviceAccountEmail: string | null;
    /** Ключ есть, но не читается — текст по-русски; иначе null. */
    keyProblem: string | null;
    /** Запросы к Google идут через исходящий прокси. */
    viaProxy: boolean;
}

/** Разобранные настройки портала `report_sheet_*`. */
export interface KpiSheetSettings {
    /** Ночная запись включена. */
    enabled: boolean;
    /** Значение настройки ссылки как есть. */
    spreadsheetRaw: string;
    /** ID таблицы из ссылки; не задано или не разбирается — null. */
    spreadsheetId: string | null;
    /** Ссылка на файл по ID; нет ID — null. */
    spreadsheetUrl: string | null;
    /** Наш лист в файле клиента. */
    tabName: string;
    /** Сегодняшние строки обновляются каждый час в рабочее время. */
    todayHourly: boolean;
    /** Сколько прошлых дней ночью перезаписывается (вчера включительно). */
    backfillDays: number;
}

/** Итог последней удачной записи дня. */
export interface KpiSheetWriteMark {
    at: string;
    updated: number;
    appended: number;
    ms: number;
    requests: number;
    viaProxy: boolean;
    /** Куда записан день (пусто — записан до того, как стали хранить). */
    spreadsheetId: string;
    tabName: string;
}

/** Состояние дня с сервера: записан, ошибка, в текущую таблицу не писался. */
export const KPI_SHEET_DAY_STATUS = {
    ok: 'ok',
    error: 'error',
    missing: 'missing',
} as const;
export type KpiSheetDayStatusCode =
    (typeof KPI_SHEET_DAY_STATUS)[keyof typeof KPI_SHEET_DAY_STATUS];

/** День записи (местный день портала). */
export interface KpiSheetDay {
    /** День YYYY-MM-DD. */
    day: string;
    status: KpiSheetDayStatusCode;
    /** Строк дня на текущем листе (после последней удачной записи). */
    rowsCount: number;
    /** Последняя удачная запись (ISO); удачной не было — null. */
    syncedAt: string | null;
    /** Последняя попытка записи (ISO), удачная или нет; не писался — null. */
    attemptedAt: string | null;
    /** Почему не записан (по-русски); нет ошибки — null. */
    error: string | null;
    /** Пометка: день записан в другой файл или лист; нет — null. */
    note: string | null;
    write: KpiSheetWriteMark | null;
}

export interface KpiSheetSummary {
    ok: number;
    error: number;
    missing: number;
    /** Строк на листе за дни периода. */
    rows: number;
}

/** Ответ GET admin/kpi-sheet/status. */
export interface KpiSheetStatus extends KpiSheetAccount {
    domain: string;
    from: string;
    to: string;
    settings: KpiSheetSettings;
    /** Хранилище показателей по дням наполняется (числа — только оттуда). */
    storeEnabled: boolean;
    /** Планы по дням включены (колонки планов на листе). */
    plansByDay: boolean;
    summary: KpiSheetSummary;
    days: KpiSheetDay[];
}

/** Неустранённая ошибка дня: последняя попытка записи дня не прошла. */
export interface KpiSheetLastError {
    day: string;
    /** Когда пробовали (ISO). */
    at: string | null;
    /** Почему (по-русски). */
    error: string;
}

/** Строка общего списка порталов с таблицами. */
export interface KpiSheetPortalItem {
    portalId: number;
    domain: string;
    enabled: boolean;
    spreadsheetId: string | null;
    spreadsheetUrl: string | null;
    tabName: string;
    todayHourly: boolean;
    /** Последний записанный день; не писали — null. */
    lastWrittenDay: string | null;
    /** Когда он записан (ISO); не писали — null. */
    lastWrittenAt: string | null;
    /** Пометка к нему (записан в другой файл или лист); нет — null. */
    lastWrittenNote: string | null;
    /**
     * Дней за последние 31 день (включая сегодня) с неустранённой ошибкой:
     * последняя попытка дня не прошла. Удачная запись ДРУГОГО дня их не
     * гасит; день уходит из счёта, только когда сам записан.
     */
    errorDays: number;
    /** Самая свежая из этих ошибок (по времени попытки); errorDays = 0 — null. */
    lastError: KpiSheetLastError | null;
}

/** Ответ GET admin/kpi-sheet/list. */
export interface KpiSheetPortalList extends KpiSheetAccount {
    portals: KpiSheetPortalItem[];
}

/** Ответ POST admin/kpi-sheet/check. */
export interface KpiSheetCheckResult {
    domain: string;
    /** Файл открыт, наш лист есть (или создан), пробная запись прошла. */
    ok: boolean;
    /** Код причины отказа — только для подсветки, человеку не показывается. */
    errorCode: string | null;
    /** Итог словами: что получилось или что сделать. */
    message: string;
    spreadsheetId: string | null;
    /** Название файла; файл не открылся — null. */
    fileTitle: string | null;
    tabName: string;
    tabExisted: boolean;
    tabCreated: boolean;
    tabAdopted: boolean;
    /** Пробная запись прошла — права «Редактор», а не «Читатель». */
    probeWritten: boolean;
    serviceAccountEmail: string | null;
    viaProxy: boolean;
    ms: number;
    requests: number;
    /** Предупреждения по настройкам портала. */
    notes: string[];
}

/** Чем кончилась постановка записи. */
export const KPI_SHEET_WRITE_STATUS = {
    queued: 'queued',
    alreadyRunning: 'already-running',
    notConfigured: 'not-configured',
} as const;
export type KpiSheetWriteStatus =
    (typeof KPI_SHEET_WRITE_STATUS)[keyof typeof KPI_SHEET_WRITE_STATUS];

/** Ответ POST admin/kpi-sheet/write. */
export interface KpiSheetWriteResult {
    domain: string;
    status: KpiSheetWriteStatus;
    /** Дни записи; не заданы — окно ночной записи (null). */
    from: string | null;
    to: string | null;
    jobId: string | null;
    /** Пояснение сервера для человека. */
    message: string;
    notes: string[];
}

/** Дни YYYY-MM-DD включительно. */
export interface KpiSheetDayRange {
    from: string;
    to: string;
}

/** Портал и период — запрос состояния дней. */
export interface KpiSheetPeriod extends KpiSheetDayRange {
    domain: string;
}

/** «Записать сейчас»: портал и, по желанию, оба края периода. */
export interface KpiSheetWriteRequest {
    domain: string;
    from?: string;
    to?: string;
}

/**
 * День глазами админки: записан в текущую таблицу, ошибка, записан в
 * другой файл или лист, не записан.
 */
export const KPI_SHEET_DAY_KIND = {
    written: 'written',
    error: 'error',
    elsewhere: 'elsewhere',
    missing: 'missing',
} as const;
export type KpiSheetDayKind =
    (typeof KPI_SHEET_DAY_KIND)[keyof typeof KPI_SHEET_DAY_KIND];

/** Какие дни писать: окно ночной записи или выбранные даты. */
export const KPI_SHEET_WRITE_MODE = {
    window: 'window',
    dates: 'dates',
} as const;
export type KpiSheetWriteMode =
    (typeof KPI_SHEET_WRITE_MODE)[keyof typeof KPI_SHEET_WRITE_MODE];
