'use client';

import { ToneBadge } from '@workspace/april-ui/badges';
import type { ContactOrigin } from '../model';
import { CONTACT_ORIGIN_VIEW } from '../lib/contact-view.util';

export interface ContactOriginBadgeProps {
    origin: ContactOrigin;
    className?: string;
}

/** Пометка источника контакта: сделка, компания или оба места. */
export const ContactOriginBadge = ({ origin, className }: ContactOriginBadgeProps) => {
    const view = CONTACT_ORIGIN_VIEW[origin];

    return (
        <ToneBadge tone={view.tone} variant="soft" size="sm" title={view.hint} className={className}>
            {view.label}
        </ToneBadge>
    );
};
