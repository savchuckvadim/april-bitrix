import { isBlocking, WEIGHT_MISMATCH_CODE, type RuleViolation } from '@/modules/entities/composition';
import type { CompositionMessagesData } from '../model/types';

/**
 * Нарушения состава для показа менеджеру. Пока видна плашка Универсала,
 * расхождение веса уже объяснено ею вместе с кнопкой перехода: жёлтая строка
 * weight/mismatch повторила бы то же самое, её убираем. Остальные нарушения
 * остаются как есть.
 */
export const hideUniversalWeightMismatch = (
    violations: RuleViolation[],
    universalHintShown: boolean,
): RuleViolation[] =>
    universalHintShown
        ? violations.filter(violation => violation.code !== WEIGHT_MISMATCH_CODE)
        : violations;

/** Сообщения по цветам блока */
export interface CompositionMessageGroups {
    /** Красные: отказ последнего действия и ошибки состава */
    errors: RuleViolation[];
    /** Жёлтые: предупреждения-подсветка */
    warnings: RuleViolation[];
    /** Синие: автоправки последнего действия */
    autoFixes: string[];
    /** Сказать нечего — блок не рисуется */
    empty: boolean;
}

export const groupCompositionMessages = ({
    violations,
    blocked,
    autoFixes,
}: CompositionMessagesData): CompositionMessageGroups => {
    const errors = [...blocked, ...violations.filter(isBlocking)];
    const warnings = violations.filter(violation => !isBlocking(violation));
    return {
        errors,
        warnings,
        autoFixes,
        empty: !errors.length && !warnings.length && !autoFixes.length,
    };
};
