'use client';

import { useState } from 'react';
import { Button } from '@workspace/ui/components/button';
import {
    Table,
    TableBody,
    TableHead,
    TableHeader,
    TableRow,
} from '@workspace/ui/components/table';
import {
    DATA_IMPORT_COLLAPSED_ITEMS,
    DATA_IMPORT_PREVIEW_TEXT,
    DATA_IMPORT_TEXT,
    type DataImportPreviewCompany,
} from '@/modules/entities/data-import';
import { CompanyTableRow } from './CompanyTableRow';

const T = DATA_IMPORT_PREVIEW_TEXT.companies;

/** Порядок колонок таблицы (13 — см. COMPANY_TABLE_COLUMNS). */
const HEADERS = [
    T.cols.title,
    T.cols.inn,
    T.cols.region,
    T.cols.address,
    T.cols.phones,
    T.cols.emails,
    T.cols.source,
    T.cols.listName,
    T.cols.segment,
    T.cols.amount,
    T.cols.competitor,
    T.cols.comment,
    T.cols.contacts,
] as const;

interface PreviewCompaniesTableProps {
    /** Первые компании файла (бэк отдаёт до 50). */
    companies: readonly DataImportPreviewCompany[];
    /** Компаний в файле всего. */
    total: number;
    brandTitles: ReadonlyMap<string, string>;
}

/**
 * Компании файла таблицей — как они лягут в Битрикс: по строке на компанию,
 * контакты раскрываются под ней. Пустое — «—». На узком экране таблица
 * прокручивается вбок.
 */
export const PreviewCompaniesTable = ({ companies, total, brandTitles }: PreviewCompaniesTableProps) => {
    const [all, setAll] = useState(false);
    if (companies.length === 0) return null;
    const shown = all ? companies : companies.slice(0, DATA_IMPORT_COLLAPSED_ITEMS);
    const note = T.sampleNote(companies.length, total);
    return (
        <div className="space-y-1">
            <h4 className="text-sm font-medium">
                {T.title}
                {note && <span className="ml-1 text-xs font-normal text-muted-foreground">{note}</span>}
            </h4>
            <Table>
                <TableHeader>
                    <TableRow>
                        {HEADERS.map(header => (
                            <TableHead key={header} className="text-xs">
                                {header}
                            </TableHead>
                        ))}
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {shown.map(company => (
                        <CompanyTableRow key={company.groupKey} company={company} brandTitles={brandTitles} />
                    ))}
                </TableBody>
            </Table>
            {companies.length > DATA_IMPORT_COLLAPSED_ITEMS && (
                <Button variant="link" size="sm" className="h-6 px-0 text-xs" onClick={() => setAll(!all)}>
                    {all
                        ? DATA_IMPORT_TEXT.preview.collapse
                        : `${DATA_IMPORT_TEXT.preview.showAll} (${companies.length.toLocaleString('ru-RU')})`}
                </Button>
            )}
        </div>
    );
};
