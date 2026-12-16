'use client';
import { PERIOD_SHIFT_HINT_TEXT } from '../lib/report-filter.texts';

interface PeriodShiftHintProps {
    /** Подпись показанного периода внутри фразы: «ноябрь 2026». */
    label: string;
    /** «вернуться к текущему»: показать период фильтра. */
    onReturn: () => void;
}

/**
 * Подсказка под периодом в панели фильтров, когда стрелками в шапке открыт
 * не период фильтра: «Сейчас открыт: ноябрь 2026 — вернуться к текущему».
 * Сама панель показывает период фильтра — его и откроет «Применить».
 */
export const PeriodShiftHint = ({ label, onReturn }: PeriodShiftHintProps) => (
    <p
        className="text-xs text-muted-foreground"
        title={PERIOD_SHIFT_HINT_TEXT.returnHint}
    >
        {PERIOD_SHIFT_HINT_TEXT.shownPrefix} {label} —{' '}
        <button
            type="button"
            className="cursor-pointer text-foreground underline underline-offset-2 hover:no-underline"
            onClick={onReturn}
        >
            {PERIOD_SHIFT_HINT_TEXT.returnLabel}
        </button>
    </p>
);
