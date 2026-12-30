import { FC } from 'react';
import { TONE_BORDER, TONE_SOFT } from '@workspace/april-ui/tones';
import { Button } from '@workspace/ui/components/button';
import { cn } from '@workspace/ui/lib/utils';
import { useTaskMark } from '@/modules/entities/EventServiceTask/hooks/use-task-mark';
import { getMarkView } from '../../../lib/mark-view';

const HINT_ID = 'signal-mark-hint';

/** Оценка сигнала: каждое нажатие переключает её на следующую. */
const Mark: FC = () => {
    const { currentMark, isMarkLoading, updateTaskMark } = useTaskMark();
    const { text, tone, Icon } = getMarkView(currentMark);

    return (
        <div className="flex flex-col gap-1.5">
            <div className="flex flex-wrap items-center gap-2 text-sm font-medium">
                Оценка сигнала
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={updateTaskMark}
                    disabled={isMarkLoading}
                    aria-label={`Оценка сигнала: ${text}`}
                    aria-describedby={HINT_ID}
                    className={cn(TONE_BORDER[tone], TONE_SOFT[tone])}
                >
                    <Icon aria-hidden />
                    {text}
                </Button>
            </div>
            <p id={HINT_ID} className="text-xs text-muted-foreground">
                Не забудьте оценить правильность сигнала, поставив оценку в
                задаче
            </p>
        </div>
    );
};

export default Mark;
