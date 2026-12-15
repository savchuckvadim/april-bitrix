'use client';

import { Button } from '@workspace/ui/components/button';
import { GlassDialog } from '@workspace/april-ui';
import { calendarRowCells } from '../../lib/plan-calendar-view.util';
import { formatPlanDay } from '../../lib/plan-norms-view.util';
import { PLANS_BY_DAY_TEXT } from '../../lib/plans-by-day.texts';
import type {
    PlanCalendar,
    PlanDaySaveRequest,
} from '../../model/plans-by-day.types';
import { PlanDayMarkForm } from './PlanDayMarkForm';
import { PlanOverrideForm } from './PlanOverrideForm';

const T = PLANS_BY_DAY_TEXT.day;

/** Какой день какого сотрудника правим. */
export interface PlanDayTarget {
    userId: number;
    day: string;
}

interface PlanDayEditDialogProps {
    target: PlanDayTarget | null;
    calendar: PlanCalendar;
    nameOf: (userId: number) => string;
    /** Показатель правки плана (выбран в календаре); нет — без правки. */
    code: string | null;
    indicatorName: string;
    busy: boolean;
    error: string | null;
    onSaveDay: (day: PlanDaySaveRequest) => void;
    onSaveOverride: (value: number, comment: string | null) => void;
    onDeleteOverride: () => void;
    onClose: () => void;
}

/**
 * Правка дня сотрудника: отметка (был / полдня / не было, причина,
 * комментарий) и правка плана выбранного показателя на эту дату. Прошлые
 * дни правятся так же — план пересчитается.
 */
export const PlanDayEditDialog = ({
    target,
    calendar,
    nameOf,
    code,
    indicatorName,
    busy,
    error,
    onSaveDay,
    onSaveOverride,
    onDeleteOverride,
    onClose,
}: PlanDayEditDialogProps) => {
    const user = target
        ? calendar.users.find(item => item.userId === target.userId)
        : undefined;
    const cell =
        target && user
            ? calendarRowCells(calendar, user, code).find(
                  item => item.day === target.day,
              )
            : undefined;

    return (
        <GlassDialog
            open={target !== null}
            onOpenChange={open => !open && onClose()}
            size="sm"
        >
            {target && cell && (
                <div
                    key={`${target.userId}:${target.day}:${code ?? ''}`}
                    className="flex flex-col gap-3"
                >
                    <h3 className="text-base font-semibold">
                        {T.title(
                            nameOf(target.userId),
                            formatPlanDay(target.day),
                        )}
                    </h3>
                    {!cell.working && (
                        <p className="text-xs text-muted-foreground">
                            {T.weekend}
                        </p>
                    )}
                    <PlanDayMarkForm
                        mark={cell.mark}
                        reasons={calendar.reasons}
                        busy={busy}
                        onSave={day =>
                            onSaveDay({
                                ...day,
                                userId: target.userId,
                                day: target.day,
                            })
                        }
                    />
                    {code && (
                        <PlanOverrideForm
                            indicatorName={indicatorName}
                            override={cell.override}
                            planOfDay={cell.plan}
                            busy={busy}
                            onSave={onSaveOverride}
                            onDelete={onDeleteOverride}
                        />
                    )}
                    {error && (
                        <p className="text-xs text-destructive">{error}</p>
                    )}
                    <div className="flex justify-end">
                        <Button variant="outline" size="sm" onClick={onClose}>
                            {T.close}
                        </Button>
                    </div>
                </div>
            )}
        </GlassDialog>
    );
};
