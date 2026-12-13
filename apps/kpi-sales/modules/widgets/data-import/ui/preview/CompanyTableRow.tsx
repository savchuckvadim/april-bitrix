'use client';

import { useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { Button } from '@workspace/ui/components/button';
import { TableCell, TableRow } from '@workspace/ui/components/table';
import {
    amountText,
    cellText,
    competitorLabel,
    DATA_IMPORT_PREVIEW_TEXT,
    DATA_IMPORT_TEXT,
    innText,
    joinedText,
    phonesText,
    type DataImportPreviewCompany,
} from '@/modules/entities/data-import';
import { CompanyContactsRow } from './CompanyContactsRow';

const T = DATA_IMPORT_PREVIEW_TEXT.companies;

/** Колонок в таблице компаний — для строки контактов на всю ширину. */
export const COMPANY_TABLE_COLUMNS = 13;

interface CompanyTableRowProps {
    company: DataImportPreviewCompany;
    /** Названия брендов конкурентов по коду. */
    brandTitles: ReadonlyMap<string, string>;
}

const WIDE = 'min-w-44 whitespace-normal align-top';

/** Компания файла строкой таблицы; контакты раскрываются под ней. */
export const CompanyTableRow = ({ company, brandTitles }: CompanyTableRowProps) => {
    const [open, setOpen] = useState(false);
    const contacts = company.contacts.length;
    const Chevron = open ? ChevronDown : ChevronRight;
    return (
        <>
            <TableRow className="text-xs">
                <TableCell className={`${WIDE} text-sm font-medium`}>
                    {company.title || DATA_IMPORT_TEXT.noTitle}
                </TableCell>
                <TableCell className="align-top tabular-nums">{innText(company)}</TableCell>
                <TableCell className="align-top">{cellText(company.region)}</TableCell>
                <TableCell className={WIDE}>{cellText(company.legalAddress)}</TableCell>
                <TableCell className="align-top tabular-nums">{phonesText(company.phones)}</TableCell>
                <TableCell className="align-top">{joinedText(company.emails)}</TableCell>
                <TableCell className="align-top">{cellText(company.source)}</TableCell>
                <TableCell className="align-top">{cellText(company.listName)}</TableCell>
                <TableCell className="align-top">{cellText(company.segment)}</TableCell>
                <TableCell className="align-top tabular-nums">{amountText(company)}</TableCell>
                <TableCell className={WIDE}>
                    {company.competitors.length === 0
                        ? DATA_IMPORT_PREVIEW_TEXT.empty
                        : company.competitors.map(competitor => (
                              <div key={competitor.raw}>
                                  {competitorLabel(brandTitles, competitor)}
                                  <div className="text-[11px] text-muted-foreground">«{competitor.raw}»</div>
                              </div>
                          ))}
                </TableCell>
                <TableCell className={`${WIDE} whitespace-pre-line`}>{cellText(company.comment)}</TableCell>
                <TableCell className="align-top">
                    {contacts === 0 ? (
                        <span className="tabular-nums">0</span>
                    ) : (
                        <Button
                            variant="ghost"
                            size="sm"
                            className="h-6 gap-0.5 px-1 text-xs tabular-nums"
                            aria-expanded={open}
                            aria-label={open ? T.hideContacts : T.showContacts}
                            onClick={() => setOpen(!open)}
                        >
                            <Chevron className="size-3.5" />
                            {contacts}
                        </Button>
                    )}
                </TableCell>
            </TableRow>
            {open && <CompanyContactsRow contacts={company.contacts} colSpan={COMPANY_TABLE_COLUMNS} />}
        </>
    );
};
