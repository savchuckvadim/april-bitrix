import type { BuildError, BuildErrorPlace } from '@/modules/entities/row-set';
import { ROUTE_KONSTRUCTOR } from '@/modules/shared/lib/routing';

export type FixRoute = ROUTE_KONSTRUCTOR.COMPLECT | ROUTE_KONSTRUCTOR.PRICES;

const FIX_ROUTES: ReadonlyArray<{ place: BuildErrorPlace; route: FixRoute }> = [
    { place: 'complect', route: ROUTE_KONSTRUCTOR.COMPLECT },
    { place: 'prices', route: ROUTE_KONSTRUCTOR.PRICES },
];

/** Экраны, где исправляют ошибки, закрывшие документы, в порядке шагов; пусто — документы открыты. */
export const routesToFix = (errors: readonly BuildError[]): FixRoute[] => {
    const places = new Set(errors.filter(error => error.closesSteps).map(error => error.fixedOn));
    return FIX_ROUTES.filter(({ place }) => places.has(place)).map(({ route }) => route);
};
