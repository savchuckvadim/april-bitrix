'use client';

import { Pager } from '@workspace/april-ui';
import {
    DATA_IMPORT_DUPLICATES_PAGE_SIZE,
    DATA_IMPORT_TEXT,
    type DataImportCompanyAction,
    type DataImportCompanyMatchesView,
    type DataImportDuplicatesPage,
} from '@/modules/entities/data-import';
import type { DataImportCompanyDecision } from '@/modules/feature/data-import';
import { DuplicatesCompany } from './DuplicatesCompany';

interface DuplicatesListProps {
    page: DataImportDuplicatesPage;
    pageNumber: number;
    loading: boolean;
    domain: string;
    names: ReadonlyMap<string, string>;
    /** Решение по компании; null — список только для просмотра. */
    decisionOf: ((company: DataImportCompanyMatchesView) => DataImportCompanyDecision) | null;
    onAction: (groupKey: string, action: DataImportCompanyAction, base: DataImportCompanyAction) => void;
    onPageChange: (page: number) => void;
}

const T = DATA_IMPORT_TEXT.duplicates;

/** Компании с совпадениями — постранично (страницы считает бэк). */
export const DuplicatesList = ({
    page,
    pageNumber,
    loading,
    domain,
    names,
    decisionOf,
    onAction,
    onPageChange,
}: DuplicatesListProps) => {
    if (page.total === 0) return <p className="text-sm text-muted-foreground">{T.matchesNone}</p>;
    return (
        <div className="space-y-2">
            <h4 className="text-sm font-medium">
                {T.matchesList}
                <span className="ml-1 text-xs font-normal text-muted-foreground tabular-nums">
                    {page.total.toLocaleString('ru-RU')}
                </span>
            </h4>
            <ul className="space-y-2">
                {page.companies.map((company: DataImportCompanyMatchesView) => (
                    <DuplicatesCompany
                        key={company.groupKey}
                        company={company}
                        domain={domain}
                        names={names}
                        decision={decisionOf ? decisionOf(company) : null}
                        onAction={onAction}
                    />
                ))}
            </ul>
            <Pager
                page={pageNumber}
                pageSize={DATA_IMPORT_DUPLICATES_PAGE_SIZE}
                total={page.total}
                loading={loading}
                onPageChange={onPageChange}
            />
        </div>
    );
};
