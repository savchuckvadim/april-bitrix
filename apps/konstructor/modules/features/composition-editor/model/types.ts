import {
    NO_PERSONAL_ALERT_LEVELS,
    type AlertLevels,
    type PersonalAlertLevels,
    type RuleViolation,
} from '@/modules/entities/composition';

/**
 * Как менеджеру удобнее видеть наполнение: один и тот же состав и одни правила,
 * разная вёрстка. Выбор и видимость весов — личная настройка пользователя.
 */
export type CompositionViewMode = 'classic' | 'cards' | 'flat' | 'dense' | 'summary';

/**
 * Где стоят сообщения о составе: `top` — над списком блоков, в потоке
 * (экран «Комплект»); `bottom` — под блоками, прилипая к низу прокрутки (окна).
 */
export type CompositionMessagesPlacement = 'top' | 'bottom';

/** Что сказать менеджеру о составе */
export interface CompositionMessagesData {
    /** Нарушения текущего состава (подсветка) */
    violations: RuleViolation[];
    /** Отказ последнего действия в режиме правил */
    blocked: RuleViolation[];
    /** Автоправки последнего действия */
    autoFixes: string[];
    /** Строгость предупреждений; без неё — жёлтым */
    levels?: AlertLevels;
}

/** Как метить вес блока: у каждого вида своя метка */
export type WeightMarkKind = 'tag' | 'number' | 'dots';

export interface CompositionViewSettings {
    mode: CompositionViewMode;
    /** Метки веса у блоков; общий вес комплекта виден всегда */
    showWeights: boolean;
    /**
     * Личная строгость предупреждений о составе. Хранится вместе с видом: одна
     * запись и один запрос на старте.
     */
    alerts: PersonalAlertLevels;
}

/** Чья настройка: без владельца (публичная версия) вид живёт только в браузере. */
export interface CompositionViewOwner {
    domain: string;
    bxUserId: number;
}

export const DEFAULT_COMPOSITION_VIEW: CompositionViewSettings = {
    mode: 'classic',
    showWeights: true,
    alerts: NO_PERSONAL_ALERT_LEVELS,
};

export const COMPOSITION_VIEW_OPTIONS: ReadonlyArray<{
    value: CompositionViewMode;
    label: string;
}> = [
    { value: 'classic', label: 'Классика' },
    { value: 'cards', label: 'Карточки' },
    { value: 'flat', label: 'Секции' },
    { value: 'dense', label: 'Плотно' },
    { value: 'summary', label: 'Сводка' },
];

export const WEIGHT_MARK_BY_VIEW: Record<CompositionViewMode, WeightMarkKind> = {
    classic: 'number',
    cards: 'tag',
    flat: 'number',
    dense: 'dots',
    summary: 'number',
};
