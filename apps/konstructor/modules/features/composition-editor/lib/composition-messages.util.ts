import { alertToneOf, isBlocking, type RuleViolation } from '@/modules/entities/composition';
import type { CompositionMessagesData } from '../model/types';

/** Сообщения по цветам блока */
export interface CompositionMessageGroups {
    /** Красные: отказ последнего действия и ошибки состава */
    errors: RuleViolation[];
    /** Красные с пульсацией: нарушения, которым строгость предупреждений дала красный */
    alerts: RuleViolation[];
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
    levels,
}: CompositionMessagesData): CompositionMessageGroups => {
    const errors = [...blocked, ...violations.filter(isBlocking)];
    const soft = violations.filter(violation => !isBlocking(violation));
    const alerts = soft.filter(violation => alertToneOf(violation, levels) === 'error');
    const warnings = soft.filter(violation => alertToneOf(violation, levels) === 'warning');
    return {
        errors,
        alerts,
        warnings,
        autoFixes,
        empty: !errors.length && !alerts.length && !warnings.length && !autoFixes.length,
    };
};
