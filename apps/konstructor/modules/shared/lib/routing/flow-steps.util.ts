import type { StepNavItem } from '@workspace/april-ui/navigation';
import { BITRIX_FLOW_SURFACE, type FlowSurface } from './flow-surface';
import {
    KONSTRUCTOR_ROUTE_PATH,
    type FlowRoute,
    type FlowStep,
    type ROUTE_KONSTRUCTOR,
} from './routes';

const isUnder = (pathname: string, path: string): boolean =>
    pathname === path || pathname.startsWith(`${path}/`);

/** Адрес на экране маршрута (или внутри него) с учётом префикса поверхности. */
export const isAtRoute = (
    pathname: string,
    route: ROUTE_KONSTRUCTOR,
    surface: Pick<FlowSurface, 'basePath'> = BITRIX_FLOW_SURFACE,
): boolean => isUnder(pathname, `${surface.basePath}${KONSTRUCTOR_ROUTE_PATH[route]}`);

/** Шаг, которому принадлежит адрес (`/document/offer` — шагу «Документ»). */
export const findCurrentFlowRoute = (
    pathname: string,
    surface: FlowSurface = BITRIX_FLOW_SURFACE,
): FlowRoute | null =>
    surface.steps.find(step =>
        isUnder(pathname, `${surface.basePath}${KONSTRUCTOR_ROUTE_PATH[step.route]}`),
    )?.route ?? null;

export interface FlowNeighbours {
    prev: FlowStep | null;
    next: FlowStep | null;
    /** Есть куда вернуться: предыдущий шаг или стартовый экран перед первым */
    canGoBack: boolean;
}

/**
 * Соседи шага, которому принадлежит адрес. Вне шагов (старт, настройки)
 * соседей нет; у первого шага нет предыдущего, у последнего следующего.
 */
export const findFlowNeighbours = (
    pathname: string,
    surface: FlowSurface = BITRIX_FLOW_SURFACE,
): FlowNeighbours => {
    const current = findCurrentFlowRoute(pathname, surface);
    const index = surface.steps.findIndex(step => step.route === current);
    const prev = index > 0 ? (surface.steps[index - 1] ?? null) : null;
    const next = index >= 0 ? (surface.steps[index + 1] ?? null) : null;
    return { prev, next, canGoBack: Boolean(prev) || surface.hasStartScreen };
};

/**
 * Состояния шагов для степпера: до текущего — пройдены, после — впереди.
 * Пока главный товар не собран, шаги дальше «Параметров» закрыты: им нечего
 * показывать. `lockedSteps` закрывает шаги по причине экрана (документам нужна
 * сделка).
 */
export const resolveFlowSteps = (
    pathname: string,
    hasMainRow: boolean,
    surface: FlowSurface = BITRIX_FLOW_SURFACE,
    lockedSteps: readonly FlowRoute[] = [],
): StepNavItem[] => {
    const current = findCurrentFlowRoute(pathname, surface);
    const currentIndex = surface.steps.findIndex(step => step.route === current);

    return surface.steps.map((step, index) => ({
        code: step.route,
        label: step.label,
        state:
            index === currentIndex
                ? 'current'
                : index < currentIndex
                  ? 'done'
                  : 'upcoming',
        disabled: (step.needsMainRow && !hasMainRow) || lockedSteps.includes(step.route),
    }));
};
