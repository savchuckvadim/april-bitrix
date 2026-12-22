'use client';

import { RqLookupNote } from '@/modules/entities/bx-rq';
import type { PartySummary } from '../lib/party-summary.util';

export interface RqFromInnPartyCardProps {
    party: PartySummary;
}

/** Найденное в реестре коротко: название, ИНН, КПП, ОГРН или ОГРНИП, адрес, статус. */
export const RqFromInnPartyCard = ({ party }: RqFromInnPartyCardProps) => (
    <div className="space-y-2 rounded-md border bg-muted/40 p-3 text-sm">
        <p className="font-medium">{party.title}</p>
        <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
            {party.rows.map(row => (
                <div key={row.label} className="contents">
                    <dt className="text-muted-foreground">{row.label}</dt>
                    <dd>{row.value}</dd>
                </div>
            ))}
        </dl>
        {party.statusWarning ? <RqLookupNote tone="warning">{party.statusWarning}</RqLookupNote> : null}
    </div>
);
