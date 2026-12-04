'use client';

import { SectionCard } from '@workspace/april-ui/surfaces';
import type { CallPageMethodologyDto } from '@/modules/entities/call-page';
import { hasMethodologyContent, methodologySummary } from '../lib/call-page-cards';
import { methodologyGroups } from '../lib/call-methodology-groups';
import { CallCheckpointRow } from './CallCheckpointRow';
import { CallMethodologyGroups } from './goal/CallMethodologyGroups';

interface CallMethodologyCardProps {
    methodology: CallPageMethodologyDto | null;
    onOpenHighlight: (id: string | null) => void;
    /**
     * Раскладка «от цели»: пункты по группам методики, свёрнутыми. Групп в
     * ответе нет или ни одна группа с названием не получила пунктов —
     * список, как раньше.
     */
    grouped?: boolean;
}

/**
 * Проверка звонка по методике продаж портала: пункты, статусы, цитаты. Число
 * в сводке выключено видом разбора портала — строки «Выполнено пунктов» нет,
 * статусы пунктов остаются. Показать нечего — карточки нет.
 */
export const CallMethodologyCard = ({
    methodology,
    onOpenHighlight,
    grouped = false,
}: CallMethodologyCardProps) => {
    if (methodology === null || !hasMethodologyContent(methodology)) return null;
    const groups = grouped ? methodologyGroups(methodology) : null;
    return (
        <SectionCard
            title={methodology.title}
            description={methodologySummary(methodology) ?? undefined}
        >
            <div className="space-y-3 text-sm">
                {methodology.spiralsNote && (
                    <p className="text-muted-foreground">
                        {methodology.spiralsNote}
                    </p>
                )}
                {groups !== null && groups.length > 0 ? (
                    <CallMethodologyGroups
                        groups={groups}
                        onOpenHighlight={onOpenHighlight}
                    />
                ) : (
                    methodology.checkpoints.length > 0 && (
                        <ul className="space-y-2">
                            {methodology.checkpoints.map((checkpoint, position) => (
                                <CallCheckpointRow
                                    key={`${position}-${checkpoint.title}`}
                                    checkpoint={checkpoint}
                                    onOpenHighlight={onOpenHighlight}
                                />
                            ))}
                        </ul>
                    )
                )}
            </div>
        </SectionCard>
    );
};
