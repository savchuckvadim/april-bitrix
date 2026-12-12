'use client';

import { MicroSelect } from '@workspace/april-ui';
import {
    DATA_IMPORT_TEXT,
    type DataImportCompanyAction,
    type DataImportCompanyMatches,
} from '@/modules/entities/data-import';
import { MATCHED_ACTION_OPTIONS, toCompanyAction } from '../../lib/action-options';
import { DuplicateMatchLine } from './DuplicateMatchLine';

interface DuplicatesCompanyProps {
    company: DataImportCompanyMatches;
    domain: string;
    names: ReadonlyMap<string, string>;
    /** Решение по компании; null — решать сейчас нельзя (только смотреть). */
    action: DataImportCompanyAction | null;
    onAction: (groupKey: string, action: DataImportCompanyAction) => void;
}

const T = DATA_IMPORT_TEXT;

/** Компания файла с её совпадениями на портале и выбором, что с ней сделать. */
export const DuplicatesCompany = ({ company, domain, names, action, onAction }: DuplicatesCompanyProps) => (
    <li className="space-y-1 rounded-md border border-border/60 px-3 py-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-baseline gap-x-2 text-sm">
                <span className="font-medium">{company.title || T.noTitle}</span>
                {company.inn && (
                    <span className="text-xs text-muted-foreground tabular-nums">ИНН {company.inn}</span>
                )}
                <span className="text-xs text-muted-foreground tabular-nums">
                    {T.preview.issueRow} {company.rowNumbers.join(', ')}
                </span>
            </div>
            {action && (
                <MicroSelect
                    ariaLabel={T.duplicates.decision}
                    value={action}
                    options={[...MATCHED_ACTION_OPTIONS]}
                    onChange={value => {
                        const next = toCompanyAction(value);
                        if (next) onAction(company.groupKey, next);
                    }}
                    className="w-56"
                />
            )}
        </div>
        <ul className="space-y-1">
            {company.matches.map(match => (
                <DuplicateMatchLine
                    key={`${match.entityType}-${match.id}-${match.via}-${match.value}`}
                    match={match}
                    domain={domain}
                    names={names}
                />
            ))}
        </ul>
    </li>
);
