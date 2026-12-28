import type { BuildError } from '@/modules/entities/row-set';
import { ROUTE_KONSTRUCTOR, type FlowRoute, type FlowStep } from '@/modules/shared/lib/routing';

/**
 * Шаги, закрытые ошибками сборки: только впереди текущего, назад можно всегда.
 * Каждый шаг отвечает за своё: на «Комплекте» правят главный товар, поэтому к
 * «Ценам» не пускают его ошибки; остальные товары и наборы для сравнения правят
 * на «Ценах», поэтому к «Документу» не пускают ошибки любого товара.
 */
export const stepsLockedByErrors = (
    errors: readonly BuildError[],
    current: FlowRoute | null,
    steps: readonly FlowStep[],
): FlowRoute[] => {
    const closing = errors.filter(error => error.closesSteps);
    const currentIndex = steps.findIndex(step => step.route === current);
    if (!closing.length || currentIndex === -1) return [];

    const isLocked = (route: FlowRoute): boolean => {
        if (route === ROUTE_KONSTRUCTOR.PRICES) return closing.some(error => error.isMainRow);
        return route === ROUTE_KONSTRUCTOR.DOCUMENT;
    };
    return steps
        .slice(currentIndex + 1)
        .map(step => step.route)
        .filter(isLocked);
};
