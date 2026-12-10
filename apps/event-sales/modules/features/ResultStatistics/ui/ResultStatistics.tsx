'use client';

import { FC } from 'react';
import { ToneBadge } from '@workspace/april-ui';
import { useThemeTraits } from '@workspace/theme';
import { useAppSelector } from '@/modules/app/lib/hooks/redux';
import { RESULT_BADGES } from '../lib/result-badges';

/**
 * Счётчики результатов звонков (данные — noCall.results).
 *
 * В тихой шапке (черта темы quietHeader) не показываются: это справка, а не
 * сигнал к действию, и цветные счётчики — первое, что шумит в шапке.
 */
export const ResultStatistics: FC = () => {
    const results = useAppSelector(s => s.noCall.results);
    const isDone = useAppSelector(s => s.noCall.isDone);
    const { quietHeader } = useThemeTraits();

    if (!isDone || quietHeader) return null;

    return (
        <div className="flex flex-wrap items-center gap-1.5">
            {RESULT_BADGES.filter(badge => results[badge.key] > 0).map(
                badge => (
                    <ToneBadge
                        key={badge.key}
                        tone={badge.tone}
                        variant="soft"
                        size="sm"
                    >
                        {results[badge.key]} {badge.label}
                    </ToneBadge>
                ),
            )}
        </div>
    );
};
