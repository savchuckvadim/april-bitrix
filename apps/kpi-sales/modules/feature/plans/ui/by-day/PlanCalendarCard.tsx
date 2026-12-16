'use client';

import { useMemo, useState } from 'react';
import { format } from 'date-fns';
import { Input } from '@workspace/ui/components/input';
import { MicroSegmented, MicroSelect, SectionCard } from '@workspace/april-ui';
import type { PlanEmployee } from '../../hooks/use-plan-employees';
import { usePlanCalendar } from '../../hooks/use-plan-calendar';
import {
    PLAN_CALENDAR_MODE,
    PLAN_DAY_REASONS,
    type PlanCalendarMode,
} from '../../lib/plans-by-day.consts';
import {
    PLAN_MONTH_MAX,
    PLAN_MONTH_MIN,
} from '../../lib/plans-by-day.limits';
import {
    PLAN_DAY_REASON_LABELS,
    PLANS_BY_DAY_TEXT,
} from '../../lib/plans-by-day.texts';
import { PlanCalendarGrid } from './PlanCalendarGrid';
import { PlanDayEditDialog, type PlanDayTarget } from './PlanDayEditDialog';

const T = PLANS_BY_DAY_TEXT.calendar;

const MODE_OPTIONS = [
    { value: PLAN_CALENDAR_MODE.marks, label: T.modes.marks },
    { value: PLAN_CALENDAR_MODE.plan, label: T.modes.plan },
];

interface PlanCalendarCardProps {
    indicators: readonly { code: string; name: string }[];
    employees: readonly PlanEmployee[];
}

/**
 * «Календарь»: сотрудники × дни месяца. Сверху — на что смотреть: отметки
 * дней или план дня по показателю. Клетка открывает правку дня — отметку и
 * правку плана на дату; прошлые дни правятся так же.
 */
export const PlanCalendarCard = ({
    indicators,
    employees,
}: PlanCalendarCardProps) => {
    const [month, setMonth] = useState(() => format(new Date(), 'yyyy-MM'));
    const [mode, setMode] = useState<PlanCalendarMode>(
        PLAN_CALENDAR_MODE.marks,
    );
    const [code, setCode] = useState<string | null>(
        indicators[0]?.code ?? null,
    );
    const [target, setTarget] = useState<PlanDayTarget | null>(null);
    const userIds = useMemo(
        () => employees.map(item => item.userId),
        [employees],
    );
    const codes = useMemo(
        () => indicators.map(item => item.code),
        [indicators],
    );
    const calendar = usePlanCalendar(month, userIds, codes);
    const activeCode = code ?? indicators[0]?.code ?? null;

    const nameOf = (userId: number): string =>
        employees.find(item => item.userId === userId)?.name ??
        PLANS_BY_DAY_TEXT.norms.unknownEmployee(userId);
    const reasonName = (reason: string | null): string | null => {
        if (!reason) return null;
        const own = calendar.calendar?.reasons.find(
            item => item.code === reason,
        );
        const known = PLAN_DAY_REASONS.find(item => item === reason);
        return own?.name ?? (known ? PLAN_DAY_REASON_LABELS[known] : null);
    };
    const indicatorName =
        indicators.find(item => item.code === activeCode)?.name ?? '';

    const edit = (run: (current: PlanDayTarget) => Promise<boolean>) => {
        if (target) void run(target);
    };

    return (
        <SectionCard title={T.title} density="compact">
            <div className="flex flex-wrap items-center gap-2">
                <label className="flex items-center gap-1 text-xs text-muted-foreground">
                    {T.month}
                    <Input
                        type="month"
                        min={PLAN_MONTH_MIN}
                        max={PLAN_MONTH_MAX}
                        value={month}
                        onChange={event => {
                            if (event.target.value)
                                setMonth(event.target.value);
                        }}
                        className="h-7 w-36 text-xs"
                    />
                </label>
                <MicroSegmented
                    options={MODE_OPTIONS}
                    value={mode}
                    onChange={value =>
                        setMode(
                            value === PLAN_CALENDAR_MODE.plan
                                ? PLAN_CALENDAR_MODE.plan
                                : PLAN_CALENDAR_MODE.marks,
                        )
                    }
                    ariaLabel={T.modeAria}
                />
                {mode === PLAN_CALENDAR_MODE.plan && activeCode && (
                    <MicroSelect
                        value={activeCode}
                        options={indicators.map(item => ({
                            value: item.code,
                            label: item.name,
                        }))}
                        onChange={setCode}
                        ariaLabel={T.indicatorAria}
                        className="max-w-56"
                    />
                )}
            </div>
            <p className="text-xs text-muted-foreground">{T.legend}</p>
            {!employees.length && (
                <p className="text-sm text-muted-foreground">{T.noEmployees}</p>
            )}
            {calendar.loading && !calendar.calendar && (
                <p className="text-sm text-muted-foreground">{T.loading}</p>
            )}
            {calendar.error && !target && (
                <p className="text-sm text-destructive">{calendar.error}</p>
            )}
            {calendar.calendar?.users.length === 0 && employees.length > 0 && (
                <p className="text-sm text-muted-foreground">
                    {T.noVisibleEmployees}
                </p>
            )}
            {calendar.calendar && (
                <>
                    <PlanCalendarGrid
                        calendar={calendar.calendar}
                        nameOf={nameOf}
                        mode={mode}
                        code={activeCode}
                        reasonName={reasonName}
                        onOpen={(userId, day) => setTarget({ userId, day })}
                    />
                    <PlanDayEditDialog
                        target={target}
                        calendar={calendar.calendar}
                        nameOf={nameOf}
                        code={activeCode}
                        indicatorName={indicatorName}
                        busy={calendar.busy}
                        error={calendar.error}
                        onSaveDay={day => void calendar.saveDay(day)}
                        onSaveOverride={(value, comment) =>
                            edit(current =>
                                calendar.saveOverride({
                                    ...current,
                                    code: activeCode ?? '',
                                    value,
                                    comment,
                                }),
                            )
                        }
                        onDeleteOverride={() =>
                            edit(current =>
                                calendar.deleteOverride({
                                    ...current,
                                    code: activeCode ?? '',
                                }),
                            )
                        }
                        onClose={() => setTarget(null)}
                    />
                </>
            )}
        </SectionCard>
    );
};
