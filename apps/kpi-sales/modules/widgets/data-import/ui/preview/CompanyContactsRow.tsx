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
    cellText,
    contactName,
    DATA_IMPORT_PREVIEW_TEXT,
    joinedText,
    phonesText,
    type DataImportPreviewCompany,
} from '@/modules/entities/data-import';

const T = DATA_IMPORT_PREVIEW_TEXT.companies.contact;

interface CompanyContactsRowProps {
    contacts: DataImportPreviewCompany['contacts'];
    /** Сколько колонок у таблицы компаний — строка контактов на всю ширину. */
    colSpan: number;
}

/**
 * Контакты компании под её строкой: как контакт назовётся в Битриксе (ФИО,
 * без ФИО — по должности), должность, телефоны и почты.
 */
export const CompanyContactsRow = ({ contacts, colSpan }: CompanyContactsRowProps) => (
    <TableRow className="bg-muted/30 hover:bg-muted/30">
        <TableCell colSpan={colSpan} className="py-1 pl-6">
            <Table className="text-xs">
                <TableHeader>
                    <TableRow>
                        <TableHead className="h-7">{T.name}</TableHead>
                        <TableHead className="h-7">{T.position}</TableHead>
                        <TableHead className="h-7">{T.phones}</TableHead>
                        <TableHead className="h-7">{T.emails}</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {contacts.map(contact => (
                        <TableRow key={contact.rowNumbers.join('-')}>
                            <TableCell className="py-1">{contactName(contact)}</TableCell>
                            <TableCell className="py-1">{cellText(contact.position)}</TableCell>
                            <TableCell className="py-1 tabular-nums">{phonesText(contact.phones)}</TableCell>
                            <TableCell className="py-1">{joinedText(contact.emails)}</TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
        </TableCell>
    </TableRow>
);
