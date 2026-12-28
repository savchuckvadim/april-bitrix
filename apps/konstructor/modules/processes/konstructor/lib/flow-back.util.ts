import {
    findCurrentFlowRoute,
    findFlowNeighbours,
    invoiceIssueBack,
    isAtRoute,
    KONSTRUCTOR_ROUTE_PATH,
    ROUTE_KONSTRUCTOR,
    type FlowSurface,
    type InvoiceReturn,
    type StepReturnPoint,
} from '@/modules/shared/lib/routing';

export interface FlowBackInput {
    pathname: string;
    surface: FlowSurface;
    /** Откуда открыта форма счёта (query адреса) */
    ret: InvoiceReturn;
    /** Главная строка собрана */
    hasMainRow: boolean;
}

export interface FlowBackTarget {
    route: ROUTE_KONSTRUCTOR;
    /** Источник для вкладки «Счета»; у остальных экранов null */
    from: StepReturnPoint | null;
}

/**
 * Куда ведёт единственная «Назад» строки шагов. Форма счёта — туда, откуда
 * пришли; экран внутри шага (`/document/offer`) — на сам шаг; экран шага — на
 * предыдущий шаг, с первого — на старт. null — возвращаться некуда (первый шаг
 * публичной версии).
 */
export const resolveFlowBack = ({ pathname, surface, ret, hasMainRow }: FlowBackInput): FlowBackTarget | null => {
    if (isAtRoute(pathname, ROUTE_KONSTRUCTOR.INVOICE_ISSUE, surface)) {
        const target = invoiceIssueBack({ ...ret, hasMainRow, isExpressStep: false });
        return { route: target.route, from: target.from };
    }
    const { prev, canGoBack } = findFlowNeighbours(pathname, surface);
    const current = findCurrentFlowRoute(pathname, surface);
    if (current && pathname !== `${surface.basePath}${KONSTRUCTOR_ROUTE_PATH[current]}`) return { route: current, from: null };
    return canGoBack ? { route: prev?.route ?? ROUTE_KONSTRUCTOR.START, from: null } : null;
};
