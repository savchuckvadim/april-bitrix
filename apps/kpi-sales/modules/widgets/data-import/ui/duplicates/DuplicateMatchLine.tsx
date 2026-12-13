'use client';

import { ExternalLink } from 'lucide-react';
import { ToneBadge } from '@workspace/april-ui';
import {
    bitrixEntityUrl,
    DATA_IMPORT_TEXT,
    employeeName,
    matchViaLabel,
    type DataImportMatch,
} from '@/modules/entities/data-import';

interface DuplicateMatchLineProps {
    match: DataImportMatch;
    domain: string;
    names: ReadonlyMap<string, string>;
}

const T = DATA_IMPORT_TEXT.duplicates;

const EntityLink = ({ domain, entityType, id, title }: {
    domain: string;
    entityType: DataImportMatch['entityType'];
    id: number;
    title: string | null;
}) => (
    <a
        href={bitrixEntityUrl(domain, entityType, id)}
        target="_blank"
        rel="noreferrer"
        className="inline-flex items-center gap-0.5 text-primary hover:underline"
    >
        {title || DATA_IMPORT_TEXT.noTitle}
        <ExternalLink className="size-3" />
    </a>
);

/**
 * Одно совпадение: по какому признаку и с каким значением, с чем совпало
 * (компания или контакт — ссылкой в Битрикс), ответственный, компания
 * контакта, пометка «создана нашей загрузкой».
 */
export const DuplicateMatchLine = ({ match, domain, names }: DuplicateMatchLineProps) => {
    const responsible = employeeName(names, match.assignedById);
    return (
        <li className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
            <ToneBadge tone="warning" variant="soft" size="sm">
                {matchViaLabel(match.via)}
            </ToneBadge>
            <span className="text-muted-foreground">{match.value}</span>
            <span className="text-muted-foreground">{T.matchedWith}</span>
            <span>{DATA_IMPORT_TEXT.entity[match.entityType]}</span>
            <EntityLink domain={domain} entityType={match.entityType} id={match.id} title={match.title} />
            {responsible && (
                <span className="text-muted-foreground">
                    {T.responsible}: {responsible}
                </span>
            )}
            {match.companies?.map(company => (
                <span key={company.id} className="text-muted-foreground">
                    {T.contactOf}:{' '}
                    <EntityLink domain={domain} entityType="COMPANY" id={company.id} title={company.title} />
                </span>
            ))}
            {match.createdByImport && (
                <ToneBadge tone="info" variant="outline" size="sm">
                    {T.createdByImport}
                </ToneBadge>
            )}
        </li>
    );
};
