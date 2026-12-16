'use client';

import { Button } from '@workspace/ui/components/button';
import { cn } from '@workspace/ui/lib/utils';
import { SectionCard } from '@workspace/april-ui';
import { usePlanMirrorRun } from '../../hooks/use-plan-mirror-run';
import { PLANS_BY_DAY_TEXT } from '../../lib/plans-by-day.texts';
import { PLAN_MIRROR_TONE_CLASS } from './plan-mirror.classes';

const T = PLANS_BY_DAY_TEXT.mirror;

/**
 * «Планы в полях сотрудников»: план текущего периода пишется в поля
 * Битрикс24 сам; кнопка ставит запись сейчас, если ждать ночи не хочется.
 * Раздел и так виден только тем, кто вправе менять планы.
 */
export const PlanMirrorCard = () => {
    const mirror = usePlanMirrorRun();
    return (
        <SectionCard title={T.title} density="compact">
            <p className="text-xs text-muted-foreground">{T.hint}</p>
            <div className="flex flex-wrap items-center gap-3">
                <Button
                    size="sm"
                    variant="outline"
                    disabled={mirror.busy}
                    onClick={() => void mirror.run()}
                >
                    {T.run}
                </Button>
                {mirror.result && (
                    <p
                        role="status"
                        className={cn(
                            'text-xs',
                            PLAN_MIRROR_TONE_CLASS[mirror.result.tone],
                        )}
                    >
                        {mirror.result.text}
                    </p>
                )}
            </div>
        </SectionCard>
    );
};
