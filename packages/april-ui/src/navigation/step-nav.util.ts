import type {
    StepMarkerKind,
    StepNavItem,
    StepNavMarkerVariant,
    StepNavSize,
} from './step-nav.types';

/**
 * Вид точки шага. Текущий шаг остаётся текущим и когда переход закрыт (экран
 * занят): где менеджер находится, видно всегда. Закрытый шаг приглушён, был он
 * пройден или ещё впереди.
 */
export const stepMarkerKind = (
    step: Pick<StepNavItem, 'state' | 'disabled'>,
): StepMarkerKind => {
    if (step.state === 'current') return 'current';
    return step.disabled ? 'locked' : step.state;
};

/**
 * Имя кнопки шага в варианте с точками: «Шаг 2: Комплект». У точки нет цифры,
 * поэтому номер шага остаётся в имени — читалке и подсказке мыши.
 */
export const stepButtonName = (number: number, label: string): string =>
    `Шаг ${number}: ${label}`;

/**
 * Точка шага: текущая крупнее, пройденная закрашена, будущая пустая с
 * обводкой, закрытая мелкая и приглушённая. Цвет тона добавляет компонент.
 */
export const STEP_DOT_CLASS: Record<StepMarkerKind, string> = {
    current: 'size-3',
    done: 'size-2 opacity-70',
    upcoming: 'size-2 border border-muted-foreground/70',
    locked: 'size-1.5 bg-muted-foreground/40',
};

/** Отступы и шрифт кнопки шага: у точки нет кружка, который прижат к левому краю. */
export const STEP_BUTTON_CLASS: Record<
    StepNavMarkerVariant,
    Record<StepNavSize, string>
> = {
    number: {
        default: 'gap-2 py-1 pr-3 pl-1 text-sm',
        compact: 'gap-1.5 py-0.5 pr-2 pl-0.5 text-xs',
    },
    dot: {
        default: 'gap-2 px-2.5 py-1 text-sm',
        compact: 'gap-1.5 px-1.5 py-0.5 text-xs',
    },
};
