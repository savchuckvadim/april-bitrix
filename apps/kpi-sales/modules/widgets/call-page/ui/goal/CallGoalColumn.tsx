'use client';

import type { CallPageDto } from '@/modules/entities/call-page';
import type { CallGoalLayout } from '../../lib/call-goal-layout';
import { methodologyWithoutGoalCriteria } from '../../lib/call-goal-criteria-dedup';
import { CallFactsCard } from '../CallFactsCard';
import { CallMethodologyCard } from '../CallMethodologyCard';
import { CallObjectionsCard } from '../CallObjectionsCard';
import { CallSectionsCard } from '../CallSectionsCard';
import { CallSummaryCard } from '../CallSummaryCard';
import { CallBadgesCard } from './CallBadgesCard';
import { CallGoalCard } from './CallGoalCard';

interface CallGoalColumnProps {
    layout: CallGoalLayout;
    /** Страница, уже приведённая к виду разбора портала. */
    page: CallPageDto;
    hideScores: boolean;
    onOpenHighlight: (id: string | null) => void;
}

/**
 * Левая колонка раскладки «от цели», сверху вниз: цель (если у типа звонка
 * она заведена), бейджи, суть и итоги разговора, пункты методики по
 * группам, возражения и разделы разговора. Пустые карточки не рисуются.
 * Пункты, уже показанные критериями цели, в методике не повторяются
 * (бейджи строятся по всем пунктам — это другой взгляд).
 */
export const CallGoalColumn = ({
    layout,
    page,
    hideScores,
    onOpenHighlight,
}: CallGoalColumnProps) => (
    <>
        {layout.goal && (
            <CallGoalCard goal={layout.goal} onOpenHighlight={onOpenHighlight} />
        )}
        <CallBadgesCard
            checkpoints={page.methodology?.checkpoints ?? []}
            onOpenHighlight={onOpenHighlight}
        />
        <CallSummaryCard data={page} hideScores={hideScores} />
        <CallFactsCard facts={page.facts} onOpenHighlight={onOpenHighlight} />
        <CallMethodologyCard
            methodology={methodologyWithoutGoalCriteria(page.methodology, layout.goal)}
            onOpenHighlight={onOpenHighlight}
            grouped
        />
        <CallObjectionsCard
            objections={page.objections}
            onOpenHighlight={onOpenHighlight}
        />
        <CallSectionsCard sections={page.sections} onOpenHighlight={onOpenHighlight} />
    </>
);
