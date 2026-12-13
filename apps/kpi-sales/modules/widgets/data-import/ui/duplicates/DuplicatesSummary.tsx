'use client';

import { ToneBadge } from '@workspace/april-ui';
import {
    DATA_IMPORT_TEXT,
    formatImportCount,
    matchViaLabel,
    pastImportLabel,
    type DataImportDuplicatesSummary,
    type DataImportListItem,
    type DataImportMatchVia,
} from '@/modules/entities/data-import';
import { StatGrid } from '../common/StatGrid';
import { TextList } from '../common/TextList';

interface DuplicatesSummaryProps {
    summary: DataImportDuplicatesSummary;
    /** Загрузки портала — назвать прошлые загрузки по файлу и дате, не номером. */
    imports: readonly DataImportListItem[];
}

const T = DATA_IMPORT_TEXT.duplicates;
const VIA_ORDER: readonly DataImportMatchVia[] = ['inn', 'phone', 'email', 'title'];

/** Итог проверки: новые / уже есть, по каким признакам, совпадения с прошлыми загрузками. */
export const DuplicatesSummary = ({ summary, imports }: DuplicatesSummaryProps) => {
    const known = new Map(imports.map(item => [item.importId, item]));
    return (
        <div className="space-y-3">
            <StatGrid
                items={[
                    { label: T.companies, value: summary.companies },
                    { label: T.newCompanies, value: summary.newCompanies, tone: 'success' },
                    { label: T.withMatches, value: summary.withMatches, tone: summary.withMatches ? 'warning' : 'muted' },
                    { label: T.fromImports, value: summary.fromImports.companies, tone: 'muted' },
                ]}
            />
            <div className="flex flex-wrap items-center gap-1 text-xs">
                <span className="mr-1 text-muted-foreground">{T.byVia}:</span>
                {VIA_ORDER.map(via => (
                    <ToneBadge key={via} tone={summary.byVia[via] ? 'warning' : 'muted'} variant="outline">
                        {matchViaLabel(via)} · {formatImportCount(summary.byVia[via])}
                    </ToneBadge>
                ))}
            </div>
            {summary.fromImports.imports.length > 0 && (
                <ul className="space-y-0.5 text-xs">
                    {summary.fromImports.imports.map(item => (
                        <li key={item.importId}>
                            {pastImportLabel(known.get(item.importId))} —{' '}
                            {formatImportCount(item.matches)}
                        </li>
                    ))}
                </ul>
            )}
            <TextList title={DATA_IMPORT_TEXT.write.warnings} items={summary.warnings} tone="warning" />
        </div>
    );
};
