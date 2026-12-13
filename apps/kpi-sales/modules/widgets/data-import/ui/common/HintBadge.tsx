'use client';

import type { ReactNode } from 'react';
import { HintTooltip, ToneBadge } from '@workspace/april-ui';
import type { StatusTone } from '@workspace/april-ui/tones';

interface HintBadgeProps {
    tone: StatusTone;
    children: ReactNode;
    /** Подсказка при наведении; нет — просто бейдж. */
    hint?: string | null;
}

/** Бейдж состояния; если есть что объяснить — с подсказкой при наведении. */
export const HintBadge = ({ tone, children, hint }: HintBadgeProps) => {
    const badge = (
        <ToneBadge tone={tone} variant="soft" size="sm">
            {children}
        </ToneBadge>
    );
    if (!hint) return badge;
    return (
        <HintTooltip lines={[hint]}>
            <span tabIndex={0} className="inline-flex cursor-help">
                {badge}
            </span>
        </HintTooltip>
    );
};
