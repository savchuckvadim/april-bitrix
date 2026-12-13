'use client';

import { Info } from 'lucide-react';
import { HintTooltip, MicroSelect } from '@workspace/april-ui';
import {
    DATA_IMPORT_TEXT,
    mergeNote,
    type DataImportCompanyAction,
    type DataImportCompanyMatchesView,
} from '@/modules/entities/data-import';
import type { DataImportCompanyDecision } from '@/modules/feature/data-import';
import { companyActionOptions, toCompanyAction } from '../../lib/action-options';
import { DuplicateMatchLine } from './DuplicateMatchLine';
import { MergeNoteLine } from './MergeNoteLine';

interface DuplicatesCompanyProps {
    company: DataImportCompanyMatchesView;
    domain: string;
    names: ReadonlyMap<string, string>;
    /** Решение по компании; null — решать сейчас нельзя (только смотреть). */
    decision: DataImportCompanyDecision | null;
    onAction: (groupKey: string, action: DataImportCompanyAction, base: DataImportCompanyAction) => void;
}

const T = DATA_IMPORT_TEXT;

/**
 * Компания файла с её совпадениями на портале, выбором, что с ней сделать
 * (пояснения к вариантам — в подсказке), и строкой «что будет»: в какую
 * компанию портала допишем или почему дописать некуда.
 */
export const DuplicatesCompany = ({ company, domain, names, decision, onAction }: DuplicatesCompanyProps) => (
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
            {decision && (
                <div className="flex items-center gap-1">
                    <MicroSelect
                        ariaLabel={T.duplicates.decision}
                        value={decision.action}
                        options={[...companyActionOptions(decision.canMerge)]}
                        onChange={value => {
                            const next = toCompanyAction(value);
                            if (next) onAction(company.groupKey, next, decision.base);
                        }}
                        className="w-56"
                    />
                    <HintTooltip lines={[...T.duplicates.decisionHint]} align="end">
                        <span tabIndex={0} className="inline-flex cursor-help text-muted-foreground">
                            <Info className="size-3.5" />
                        </span>
                    </HintTooltip>
                </div>
            )}
        </div>
        {decision && <MergeNoteLine note={mergeNote(domain, decision.action, company.mergeTarget)} />}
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
