import {
    DEFAULT_ALERT_LEVELS,
    type AlertGroup,
    type AlertLevel,
    type AlertLevels,
    type AlertTone,
    type PersonalAlertLevels,
} from '../model/alert.types';
import type { CompositionMode, RuleViolation } from '../model/types';

const ALERT_LEVELS: readonly AlertLevel[] = ['warnings', 'errors', 'block'];

/** Строгость из настройки; незнакомое значение — null. */
export const toAlertLevel = (value: unknown): AlertLevel | null =>
    ALERT_LEVELS.find(level => level === value) ?? null;

/** Коды нарушений начинаются с кода правила: `lt/…` и `lt-other/…` — Legal Tech, остальное — наполнение. */
export const alertGroupOf = (violation: Pick<RuleViolation, 'code'>): AlertGroup =>
    /^lt(-other)?\//.test(violation.code) ? 'lt' : 'filling';

/** Действующая строгость: личный выбор сотрудника, без него портальная. */
export const effectiveAlertLevels = (portal: AlertLevels, personal: PersonalAlertLevels): AlertLevels => ({
    filling: personal.filling ?? portal.filling,
    lt: personal.lt ?? portal.lt,
});

/**
 * Цвет нарушения состава. Ошибка правила красная всегда, совет всегда жёлтый,
 * остальное — по строгости своей группы.
 */
export const alertToneOf = (
    violation: RuleViolation,
    levels: AlertLevels = DEFAULT_ALERT_LEVELS,
): AlertTone => {
    const level = violation.level ?? 'error';
    if (level === 'error') return 'error';
    if (level === 'advice') return 'warning';
    return levels[alertGroupOf(violation)] === 'warnings' ? 'warning' : 'error';
};

/**
 * Нарушение закрывает следующие шаги: строгость группы «не пропускать», а
 * правила у товара включены. «Без правил» менеджер включает сам, когда состав
 * нестандартный намеренно, поэтому такой товар дальше пропускаем.
 */
export const closesNextSteps = (
    violation: RuleViolation,
    levels: AlertLevels,
    mode: CompositionMode,
): boolean =>
    mode !== 'free' &&
    alertToneOf(violation, levels) === 'error' &&
    levels[alertGroupOf(violation)] === 'block';
