/**
 * Контракт замера «от открытия до первых цифр» — тело
 * `POST /api/telemetry/first-load`. Личного здесь нет: портал сервер узнаёт
 * из токена сессии, сотрудник, период и адрес страницы не передаются.
 */
export const FIRST_LOAD_PATH = '/api/telemetry/first-load';

/** Приложение. */
export const FIRST_LOAD_FRONT = {
    kpiSales: 'kpi-sales',
    konstructor: 'konstructor',
} as const;

/** Экран. kpi-sales — вкладка отчёта, конструктор — экран входа. */
export const FIRST_LOAD_PAGE = {
    all: 'all',
    events: 'events',
    callings: 'callings',
    merged: 'merged',
    digest: 'digest',
    finance: 'finance',
    ai: 'ai',
    start: 'start',
    variants: 'variants',
    document: 'document',
    catalogFailed: 'catalog-failed',
    /** Экран ещё не определён (ошибка или уход до решения). */
    other: 'other',
} as const;

/** Пройденные стадии загрузки. */
export const FIRST_LOAD_STAGE = {
    document: 'document',
    /** Файлы приложения загрузились, код начал работать. */
    scriptsLoaded: 'scripts-loaded',
    bitrixStarted: 'bitrix-started',
    sessionReady: 'session-ready',
    appData: 'app-data',
    departments: 'departments',
    filter: 'filter',
    firstRequest: 'first-request',
    eventsShown: 'events-shown',
    callsShown: 'calls-shown',
    digestShown: 'digest-shown',
    numbersShown: 'numbers-shown',
    catalogReady: 'catalog-ready',
    snapshotReady: 'snapshot-ready',
    entryShown: 'entry-shown',
} as const;

export const FIRST_LOAD_RESULT = {
    shown: 'shown',
    error: 'error',
    abandoned: 'abandoned',
} as const;

/** Как пришли цифры: ответом на запрос, по сокету, опросом очереди. */
export const FIRST_LOAD_DELIVERY = {
    ready: 'ready',
    ws: 'ws',
    poll: 'poll',
    none: 'none',
} as const;

/** Откуда цифры: ответ сервера или снимок прошлого раза из браузера. */
export const FIRST_LOAD_SOURCE = {
    server: 'server',
    snapshot: 'snapshot',
    none: 'none',
} as const;

/**
 * Вкладка за время замера: всё время на экране или хоть раз в фоне. В фоне
 * браузер тормозит страницу — такие замеры смотрят отдельно от обычных.
 */
export const FIRST_LOAD_TAB = {
    visible: 'visible',
    hidden: 'hidden',
} as const;

type ValueOf<T> = T[keyof T];

export type FirstLoadFront = ValueOf<typeof FIRST_LOAD_FRONT>;
export type FirstLoadPage = ValueOf<typeof FIRST_LOAD_PAGE>;
export type FirstLoadStage = ValueOf<typeof FIRST_LOAD_STAGE>;
export type FirstLoadResult = ValueOf<typeof FIRST_LOAD_RESULT>;
export type FirstLoadDelivery = ValueOf<typeof FIRST_LOAD_DELIVERY>;
export type FirstLoadSource = ValueOf<typeof FIRST_LOAD_SOURCE>;
export type FirstLoadTab = ValueOf<typeof FIRST_LOAD_TAB>;

/** Момент стадии — секунды от открытия страницы. */
export interface FirstLoadStageMark {
    stage: FirstLoadStage;
    seconds: number;
}

export interface FirstLoadReport {
    front: FirstLoadFront;
    page: FirstLoadPage;
    result: FirstLoadResult;
    delivery: FirstLoadDelivery;
    source: FirstLoadSource;
    tab: FirstLoadTab;
    /** От открытия страницы до результата. */
    seconds: number;
    stages: FirstLoadStageMark[];
}
