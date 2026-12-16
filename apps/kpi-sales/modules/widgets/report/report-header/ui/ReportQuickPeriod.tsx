'use client';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { HintTooltip, IconAction, MicroSegmented } from '@workspace/april-ui';
import { Button } from '@workspace/ui/components/button';
import type { QuickPeriodControls } from '@/modules/feature/report-flow';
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
    /** Состояние и действия периодов (useQuickPeriod в шапке). */
    quick: QuickPeriodControls;
}

/**
 * Периоды над отчётом — навигация поверх фильтра (решение владельца 15.12):
 * «День / Неделя / Месяц» — всегда текущий период режима (режим становится
 * режимом фильтра); стрелки — соседний период такой же длины, фильтр не
 * меняют; подпись — что открыто сейчас; ушли с периода фильтра — «К
 * текущему». У «Диапазона» из фильтра ни одна кнопка режима не нажата, а
 * стрелки сдвигают его на его же длину. Вперёд за сегодня нельзя.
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
        <IconAction
            icon={ChevronLeft}
            label={QUICK_PERIOD_TEXT.back}
            hint={QUICK_PERIOD_TEXT.backHint}
            onClick={() => quick.shift(-1)}
            disabled={!quick.canBack}
            size="sm"
            side="bottom"
        />
        <span
            className="text-xs text-muted-foreground"
            title={quick.mode ? undefined : QUICK_PERIOD_TEXT.rangeHint}
        >
            {quick.label}
        </span>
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
        {quick.isShifted && (
            <HintTooltip title={QUICK_PERIOD_TEXT.toCurrentHint} side="bottom">
                <Button
                    variant="ghost"
                    size="sm"
                    className="h-6 cursor-pointer px-2 text-xs"
                    onClick={quick.returnToCurrent}
                >
                    {QUICK_PERIOD_TEXT.toCurrent}
                </Button>
            </HintTooltip>
        )}
    </div>
);
