export type StepNavState = 'done' | 'current' | 'upcoming';

export interface StepNavItem {
    code: string;
    label: string;
    state: StepNavState;
    /** Шаг недоступен для перехода (например, нечего ещё настраивать). */
    disabled?: boolean;
}

/** compact — тесная встройка (вкладка карточки CRM): мельче кружки и шрифт. */
export type StepNavSize = 'default' | 'compact';

/**
 * Чем помечен шаг: `number` — кружок с номером, у пройденных с галкой;
 * `dot` — точка без цифр для самой низкой строки шагов.
 */
export type StepNavMarkerVariant = 'number' | 'dot';

/** Вид точки шага: кроме цвета шаги различаются размером, заливкой и обводкой. */
export type StepMarkerKind = 'current' | 'done' | 'upcoming' | 'locked';
