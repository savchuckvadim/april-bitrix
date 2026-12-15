'use client';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { IconAction, MicroSegmented } from '@workspace/april-ui';
import type { useQuickPeriod } from '@/modules/feature/report-flow';
import {
    QUICK_PERIOD_MODES,
    parseQuickPeriodMode,
} from '@/modules/entities/report/lib/quick-period.util';
import { QUICK_PERIOD_TEXT } from '../lib/report-header.texts';

const MODE_OPTIONS = QUICK_PERIOD_MODES.map(mode => ({
    value: mode,
    label: QUICK_PERIOD_TEXT.modes[mode],
}));

interface ReportQuickPeriodProps {
    /** Состояние и действия быстрых периодов (useQuickPeriod в шапке). */
    quick: ReturnType<typeof useQuickPeriod>;
}

/**
 * Быстрые периоды над отчётом: «День / Неделя / Месяц», стрелки на один
 * такой период и подпись периода. Нажатие применяет сразу — фильтр
 * открывать не нужно; «Диапазон» по-прежнему выбирается в фильтрах.
 * Вперёд за сегодняшний период нельзя.
 */
export const ReportQuickPeriod = ({ quick }: ReportQuickPeriodProps) => (
    <div className="flex flex-wrap items-center gap-1.5">
        <MicroSegmented
            options={MODE_OPTIONS}
            value={quick.mode ?? undefined}
            onChange={value => {
                const mode = parseQuickPeriodMode(value);
                if (mode) quick.selectMode(mode);
            }}
            ariaLabel={QUICK_PERIOD_TEXT.ariaLabel}
            size="xs"
        />
        {quick.canShift && (
            <IconAction
                icon={ChevronLeft}
                label={QUICK_PERIOD_TEXT.back}
                hint={QUICK_PERIOD_TEXT.backHint}
                onClick={() => quick.shift(-1)}
                size="sm"
                side="bottom"
            />
        )}
        <span
            className="text-xs text-muted-foreground"
            title={quick.canShift ? undefined : QUICK_PERIOD_TEXT.rangeHint}
        >
            {quick.label}
        </span>
        {quick.canShift && (
            <IconAction
                icon={ChevronRight}
                label={QUICK_PERIOD_TEXT.forward}
                hint={
                    quick.canForward
                        ? QUICK_PERIOD_TEXT.forwardHint
                        : QUICK_PERIOD_TEXT.forwardDisabledHint
                }
                onClick={() => quick.shift(1)}
                disabled={!quick.canForward}
                size="sm"
                side="bottom"
            />
        )}
    </div>
);
