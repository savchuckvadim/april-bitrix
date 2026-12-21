import { isBlocking, type RuleViolation } from '@/modules/entities/composition';
import type { CompositionMessagesData } from '../model/types';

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
