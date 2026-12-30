import { toAlertLevel, type PersonalAlertLevels } from '@/modules/entities/composition';
import {
    COMPOSITION_VIEW_OPTIONS,
    DEFAULT_COMPOSITION_VIEW,
    type CompositionViewMode,
    type CompositionViewSettings,
} from '../model/types';

export const isCompositionViewMode = (value: unknown): value is CompositionViewMode =>
    COMPOSITION_VIEW_OPTIONS.some(option => option.value === value);

/** Личная строгость из кэша: нет группы или незнакомое значение — как на портале */
const parsePersonalAlerts = (data: unknown): PersonalAlertLevels => {
    const alerts = (typeof data === 'object' && data !== null ? data : {}) as Partial<
        Record<keyof PersonalAlertLevels, unknown>
    >;
    return { filling: toAlertLevel(alerts.filling), lt: toAlertLevel(alerts.lt) };
};

/** Настройка из кэша: неизвестный вид или битое значение — по умолчанию */
export const parseCompositionView = (data: unknown): CompositionViewSettings | null => {
    if (typeof data !== 'object' || data === null) return null;
    const { mode, showWeights, alerts } = data as Partial<Record<keyof CompositionViewSettings, unknown>>;
    return {
        mode: isCompositionViewMode(mode) ? mode : DEFAULT_COMPOSITION_VIEW.mode,
        showWeights:
            typeof showWeights === 'boolean' ? showWeights : DEFAULT_COMPOSITION_VIEW.showWeights,
        alerts: parsePersonalAlerts(alerts),
    };
};

export type WeightDot = 'full' | 'half';

/** Самый тяжёлый вес, который ещё рисуется точками: длинный ряд вытесняет название блока */
const MAX_WEIGHT_IN_DOTS = 5;

/** Помещается ли вес точками; больший (регионы у «Вся Россия») показывается числом */
export const fitsWeightDots = (weight: number): boolean => weight <= MAX_WEIGHT_IN_DOTS;

/** Вес точками: целая — единица, половинка — 0.5 */
export const weightDots = (weight: number): WeightDot[] => {
    const dots: WeightDot[] = Array.from({ length: Math.floor(weight) }, () => 'full');
    return weight % 1 ? [...dots, 'half'] : dots;
};
