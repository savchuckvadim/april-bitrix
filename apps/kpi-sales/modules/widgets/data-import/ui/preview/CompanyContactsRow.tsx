'use client';

import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@workspace/ui/components/table';
import {
    amountText,
    cellText,
    contactName,
    DATA_IMPORT_PREVIEW_TEXT,
    joinedText,
    phonesText,
    type DataImportPreviewContactView,
} from '@/modules/entities/data-import';
import { CompetitorsCell } from './CompetitorsCell';

const T = DATA_IMPORT_PREVIEW_TEXT.companies.contact;

interface CompanyContactsRowProps {
    contacts: readonly DataImportPreviewContactView[];
    /** Названия брендов конкурентов по коду. */
    brandTitles: ReadonlyMap<string, string>;
    /** Сколько колонок у таблицы компаний — строка контактов на всю ширину. */
    colSpan: number;
}

/**
 * Контакты компании под её строкой: как контакт назовётся в Битриксе (ФИО,
 * без ФИО — по должности), должность, телефоны, почты, конкурент и сумма
 * его строки.
 */
export const CompanyContactsRow = ({ contacts, brandTitles, colSpan }: CompanyContactsRowProps) => (
    <TableRow className="bg-muted/30 hover:bg-muted/30">
        <TableCell colSpan={colSpan} className="py-1 pl-6">
            <Table className="text-xs">
                <TableHeader>
                    <TableRow>
                        <TableHead className="h-7">{T.name}</TableHead>
                        <TableHead className="h-7">{T.position}</TableHead>
                        <TableHead className="h-7">{T.phones}</TableHead>
                        <TableHead className="h-7">{T.emails}</TableHead>
                        <TableHead className="h-7">{T.competitor}</TableHead>
                        <TableHead className="h-7">{T.amount}</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {contacts.map(contact => (
                        <TableRow key={contact.rowNumbers.join('-')}>
                            <TableCell className="py-1">{contactName(contact)}</TableCell>
                            <TableCell className="py-1">{cellText(contact.position)}</TableCell>
                            <TableCell className="py-1 tabular-nums">{phonesText(contact.phones)}</TableCell>
                            <TableCell className="py-1">{joinedText(contact.emails)}</TableCell>
                            <TableCell className="py-1">
                                <CompetitorsCell competitors={contact.competitors} brandTitles={brandTitles} />
                            </TableCell>
                            <TableCell className="py-1 tabular-nums">{amountText(contact)}</TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
        </TableCell>
    </TableRow>
);
