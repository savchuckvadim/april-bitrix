'use client';

import { EntityLinkText, EntityTitle } from '@workspace/april-ui/entity';

export interface ClientIdentityProps {
    title: string;
    href: string | null;
    kindLabel: string;
    deal: { label: string; href: string | null } | null;
    /** Тонкая шапка: название мельче */
    slim?: boolean;
}

/** Кто открыт: компания крупно ссылкой на CRM, рядом — сделка. */
export const ClientIdentity = ({
    title,
    href,
    kindLabel,
    deal,
    slim = false,
}: ClientIdentityProps) => (
    <EntityTitle
        size={slim ? 'md' : 'lg'}
        title={title}
        href={href}
        kindLabel={kindLabel}
        meta={
            deal ? <EntityLinkText title={deal.label} href={deal.href} /> : null
        }
    />
);
