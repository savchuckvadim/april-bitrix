import { findCurrentFlowRoute, isAtRoute } from './flow-steps.util';
import { EXPRESS_INVOICE_SURFACE } from './flow-surface';
import { ROUTE_KONSTRUCTOR } from './routes';

/** Query-параметр источника: экран, на который ведёт «Назад» у счетов. */
export const RETURN_PARAM = 'from';
/** Шаг, с которого открыта вкладка «Счета»: форма, открытая из вкладки, несёт его сквозь себя. */
export const BACK_PARAM = 'back';

/** Шаги полного потока среди источников: на них можно вернуться «к сборке». */
export type FlowReturnPoint =
    | ROUTE_KONSTRUCTOR.PARAMS
    | ROUTE_KONSTRUCTOR.COMPLECT
    | ROUTE_KONSTRUCTOR.PRICES
    | ROUTE_KONSTRUCTOR.DOCUMENT;

/** Шаги экспресс-счёта: вкладка, открытая с них, возвращает туда же, пока экспресс идёт. */
export type ExpressReturnPoint = ROUTE_KONSTRUCTOR.EXPRESS_PARAMS | ROUTE_KONSTRUCTOR.EXPRESS_INVOICE;

/** Шаг любой поверхности: с него открыта вкладка «Счета». */
export type StepReturnPoint = FlowReturnPoint | ExpressReturnPoint;

/** Откуда пришли к счетам: шаг полного потока или экспресс-счёта, старт или журнал счетов. */
export type ReturnPoint = StepReturnPoint | ROUTE_KONSTRUCTOR.START | ROUTE_KONSTRUCTOR.INVOICES;

/**
 * Источник формы счёта: откуда пришли и, если пришли из вкладки «Счета», с
 * какого шага открыта сама вкладка (`?from=invoices&back=complect`).
 */
export interface InvoiceReturn {
    from: ReturnPoint | null;
    back: StepReturnPoint | null;
}

const FLOW_RETURN_POINTS: readonly FlowReturnPoint[] = [
    ROUTE_KONSTRUCTOR.PARAMS,
    ROUTE_KONSTRUCTOR.COMPLECT,
    ROUTE_KONSTRUCTOR.PRICES,
    ROUTE_KONSTRUCTOR.DOCUMENT,
];

const EXPRESS_RETURN_POINTS: readonly ExpressReturnPoint[] = [
    ROUTE_KONSTRUCTOR.EXPRESS_PARAMS,
    ROUTE_KONSTRUCTOR.EXPRESS_INVOICE,
];

const RETURN_POINTS: readonly ReturnPoint[] = [
    ROUTE_KONSTRUCTOR.START,
    ...FLOW_RETURN_POINTS,
    ...EXPRESS_RETURN_POINTS,
    ROUTE_KONSTRUCTOR.INVOICES,
];

/** Значение из адреса; чужое или пустое — источника нет. */
export const parseReturnPoint = (value: string | null | undefined): ReturnPoint | null =>
    RETURN_POINTS.find(point => point === value) ?? null;

/** Источник — шаг полного потока. */
export const isFlowReturnPoint = (from: ReturnPoint | null): from is FlowReturnPoint =>
    FLOW_RETURN_POINTS.some(point => point === from);

/** Источник — шаг экспресс-счёта. */
export const isExpressReturnPoint = (from: ReturnPoint | null): from is ExpressReturnPoint =>
    EXPRESS_RETURN_POINTS.some(point => point === from);

/** Источник — шаг полного потока или экспресс-счёта. */
export const isStepReturnPoint = (from: ReturnPoint | null): from is StepReturnPoint =>
    isFlowReturnPoint(from) || isExpressReturnPoint(from);

/** Что умеет отдать параметры адреса: URLSearchParams и ReadonlyURLSearchParams Next. */
interface SearchLike {
    get: (name: string) => string | null;
}

/** Источник формы счёта из адреса: `back` имеет смысл, только когда пришли из вкладки. */
export const parseInvoiceReturn = (search: SearchLike): InvoiceReturn => {
    const from = parseReturnPoint(search.get(RETURN_PARAM));
    const back = parseReturnPoint(search.get(BACK_PARAM));
    return { from, back: from === ROUTE_KONSTRUCTOR.INVOICES && isStepReturnPoint(back) ? back : null };
};

/**
 * Адрес с источником: `/invoices/new?from=document`,
 * `/invoices/new?from=invoices&back=complect`; без источника — как есть.
 */
export const withReturnPoint = (path: string, from?: ReturnPoint | null, back?: StepReturnPoint | null): string => {
    if (!from) return path;
    const tail = from === ROUTE_KONSTRUCTOR.INVOICES && back ? `&${BACK_PARAM}=${back}` : '';
    return `${path}?${RETURN_PARAM}=${from}${tail}`;
};

/**
 * Шаг, к которому ведёт источник формы: свой шаг, а из вкладки «Счета» — шаг,
 * с которого открыта вкладка. Старта и самой вкладки здесь нет.
 */
export const stepOfReturn = ({ from, back }: InvoiceReturn): StepReturnPoint | null => {
    if (isStepReturnPoint(from)) return from;
    return from === ROUTE_KONSTRUCTOR.INVOICES ? back : null;
};

/**
 * Источник для перехода с этого адреса: шаг полного потока (форма счёта —
 * шаг «Документ»), шаг экспресс-счёта или стартовый экран. Остальные экраны
 * источником не служат.
 */
export const returnPointOf = (pathname: string): ReturnPoint | null => {
    const step =
        parseReturnPoint(findCurrentFlowRoute(pathname)) ??
        parseReturnPoint(findCurrentFlowRoute(pathname, EXPRESS_INVOICE_SURFACE));
    if (step) return step;
    return isAtRoute(pathname, ROUTE_KONSTRUCTOR.START) ? ROUTE_KONSTRUCTOR.START : null;
};

/**
 * С чем кнопка «Счета» в шапке открывает вкладку: с формы счёта — исходный шаг
 * формы (её `from`, из вкладки — `back`), с остальных экранов — `returnPointOf`.
 */
export const invoicesTabFrom = (pathname: string, search: string): ReturnPoint | null => {
    if (isAtRoute(pathname, ROUTE_KONSTRUCTOR.INVOICE_ISSUE)) {
        return stepOfReturn(parseInvoiceReturn(new URLSearchParams(search)));
    }
    return returnPointOf(pathname);
};
