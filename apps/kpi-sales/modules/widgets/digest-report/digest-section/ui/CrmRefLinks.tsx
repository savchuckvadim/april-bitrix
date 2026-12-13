'use client';

import type { CrmRefLink } from '../../lib/digest-crm-refs.util';
import { CrmEntityLink } from './CrmEntityLink';

interface CrmRefLinksProps {
    domain: string;
    links: CrmRefLink[];
}

/** Привязки к CRM (компания, контакт, лид, сделка) ссылками на карточки. */
export const CrmRefLinks = ({ domain, links }: CrmRefLinksProps) => {
    if (!links.length) {
        return <span className="text-muted-foreground">без клиента</span>;
    }
    return (
        <span className="flex flex-col">
            {links.map(link => (
                <CrmEntityLink
                    key={`${link.kind}:${link.entity.id}`}
                    domain={domain}
                    kind={link.kind}
                    entity={link.entity}
                />
            ))}
        </span>
    );
};
