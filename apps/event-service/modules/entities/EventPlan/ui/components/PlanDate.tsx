import { FC } from 'react';
import { DateTimePicker } from '@workspace/ui/components/date-time-picker';
import { usePlanDate } from '../../lib/hooks/use-plan-date';

const ERROR_ID = 'plan-date-error';

/** Когда состоится следующее событие. */
export const PlanDate: FC = () => {
    const { date, error, clearError, pickDay, pickDateTime } = usePlanDate();

    return (
        <div
            role="group"
            aria-label="Дата и время звонка"
            aria-describedby={error ? ERROR_ID : undefined}
            onFocus={clearError}
            className="flex flex-col gap-1.5"
        >
            {/* Дате места больше: «26 сентября 2026» шире, чем «14:00». */}
            <DateTimePicker
                value={date}
                onChange={pickDateTime}
                onDateCommit={pickDay}
                className="grid-cols-[minmax(0,7fr)_minmax(0,5fr)]"
            />
            {error && (
                <p id={ERROR_ID} className="text-xs text-destructive">
                    {error}
                </p>
            )}
        </div>
    );
};
