/**
 * Справочник маршрутов конструктора — единственное место, где записаны пути.
 * Схема экранов и сценарии — docs/routing.md.
 */
export enum ROUTE_KONSTRUCTOR {
    ENTRY = 'entry',
    START = 'start',
    FAVORITES = 'favorites',
    PROMOTIONS = 'promotions',
    VARIANTS = 'variants',
    PARAMS = 'params',
    COMPLECT = 'complect',
    PRICES = 'prices',
    DOCUMENT = 'document',
    SETTINGS = 'settings',
    /** Витрина стилей PDF-КП — раздел шаблонов */
    PDF_STYLES = 'pdf-styles',
    REQUISITES = 'requisites',
    /** Контакты сделки и компании клиента */
    CONTACTS = 'contacts',
    /** Счета сделки: журнал выданных счетов по вариантам комплекта */
    INVOICES = 'invoices',
    /** Форма «Выставить счёт»: счёт без КП, в том числе быстрый счёт в пустой сделке */
    INVOICE_ISSUE = 'invoice-issue',
    /** Экспресс-счёт, шаг 1: тот же экран параметров, «Далее» ведёт на счёт */
    EXPRESS_PARAMS = 'express-params',
    /** Экспресс-счёт, шаг 2: форма «Выставить счёт» новой сделки без сборки */
    EXPRESS_INVOICE = 'express-invoice',
}

export const KONSTRUCTOR_ROUTE_PATH: Record<ROUTE_KONSTRUCTOR, string> = {
    [ROUTE_KONSTRUCTOR.ENTRY]: '/',
    [ROUTE_KONSTRUCTOR.START]: '/start',
    [ROUTE_KONSTRUCTOR.FAVORITES]: '/favorites',
    [ROUTE_KONSTRUCTOR.PROMOTIONS]: '/promotions',
    [ROUTE_KONSTRUCTOR.VARIANTS]: '/variants',
    [ROUTE_KONSTRUCTOR.PARAMS]: '/params',
    [ROUTE_KONSTRUCTOR.COMPLECT]: '/complect',
    [ROUTE_KONSTRUCTOR.PRICES]: '/prices',
    [ROUTE_KONSTRUCTOR.DOCUMENT]: '/document',
    [ROUTE_KONSTRUCTOR.SETTINGS]: '/settings',
    [ROUTE_KONSTRUCTOR.PDF_STYLES]: '/settings/pdf',
    [ROUTE_KONSTRUCTOR.REQUISITES]: '/requisites',
    [ROUTE_KONSTRUCTOR.CONTACTS]: '/contacts',
    [ROUTE_KONSTRUCTOR.INVOICES]: '/invoices',
    [ROUTE_KONSTRUCTOR.INVOICE_ISSUE]: '/invoices/new',
    [ROUTE_KONSTRUCTOR.EXPRESS_PARAMS]: '/express/params',
    [ROUTE_KONSTRUCTOR.EXPRESS_INVOICE]: '/express/invoice',
};

export type FlowRoute =
    | ROUTE_KONSTRUCTOR.PARAMS
    | ROUTE_KONSTRUCTOR.COMPLECT
    | ROUTE_KONSTRUCTOR.PRICES
    | ROUTE_KONSTRUCTOR.DOCUMENT
    | ROUTE_KONSTRUCTOR.EXPRESS_PARAMS
    | ROUTE_KONSTRUCTOR.EXPRESS_INVOICE;

export interface FlowStep {
    route: FlowRoute;
    label: string;
    /** Шаг открывается, только когда собран главный товар. */
    needsMainRow: boolean;
    /**
     * Экраны вне папки шага, которые ему принадлежат: на них степпер показывает
     * этот шаг текущим (форма счёта — продолжение шага «Документ»).
     */
    owns?: readonly ROUTE_KONSTRUCTOR[];
}

/** Шаги сборки в порядке прохождения (легаси GLOBAL → KONSTRUCTOR → PRODUCTS → DOCUMENT). */
export const FLOW_STEPS: FlowStep[] = [
    { route: ROUTE_KONSTRUCTOR.PARAMS, label: 'Параметры', needsMainRow: false },
    { route: ROUTE_KONSTRUCTOR.COMPLECT, label: 'Комплект', needsMainRow: true },
    { route: ROUTE_KONSTRUCTOR.PRICES, label: 'Цены', needsMainRow: true },
    {
        route: ROUTE_KONSTRUCTOR.DOCUMENT,
        label: 'Документ',
        needsMainRow: true,
        owns: [ROUTE_KONSTRUCTOR.INVOICE_ISSUE],
    },
];

/**
 * Экспресс-счёт новой сделки: параметры и сразу счёт. Шаг «Счёт» главной
 * строки не ждёт: форма умеет собрать строку сама (мастер строки).
 */
export const EXPRESS_INVOICE_STEPS: FlowStep[] = [
    { route: ROUTE_KONSTRUCTOR.EXPRESS_PARAMS, label: 'Параметры', needsMainRow: false },
    { route: ROUTE_KONSTRUCTOR.EXPRESS_INVOICE, label: 'Счёт', needsMainRow: false },
];
