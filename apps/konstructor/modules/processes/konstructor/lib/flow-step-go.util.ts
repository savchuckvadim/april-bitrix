import type { FlowRoute } from '@/modules/shared/lib/routing';

/** Что степпер даёт поверхности при клике по шагу. */
export interface FlowStepScreen {
    /** «Далее» текущего экрана (применить параметры и т. п.); экрана с ним нет — true */
    runNext: () => Promise<boolean>;
}

/** Решение поверхности перед переходом по степперу: false — остаться на шаге. */
export type FlowStepGuard = (route: FlowRoute, screen: FlowStepScreen) => boolean | void | Promise<boolean>;

export interface GoToFlowStepInput {
    route: FlowRoute;
    /** Экран занят (счёт выставляется) */
    busy: boolean;
    /** Закрытые шаги с учётом занятого экрана (flowLockedSteps) */
    locked: readonly FlowRoute[];
    onStep?: FlowStepGuard;
    runNext: () => Promise<boolean>;
    navigate: (route: FlowRoute) => void;
}

/**
 * Переход по клику в степпере: занятый экран и закрытый шаг никуда не ведут;
 * поверхность может выполнить своё (сохранить сделку, применить параметры) и
 * отказаться от перехода, вернув false. Отдаёт, состоялся ли переход.
 */
export const goToFlowStep = async ({ route, busy, locked, onStep, runNext, navigate }: GoToFlowStepInput): Promise<boolean> => {
    if (busy || locked.includes(route)) return false;
    if ((await onStep?.(route, { runNext })) === false) return false;
    navigate(route);
    return true;
};
