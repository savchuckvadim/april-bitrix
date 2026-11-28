'use client';

import { Table, TableBody, TableHead, TableHeader, TableRow } from '@workspace/ui/components/table';
import type { ContactDraftPatch, ContactTraitField, CrmContact } from '../model';
import { keyTraitFields, shortFieldName } from '../lib/contact-trait-view.util';
import { ContactsTableRow } from './ContactsTableRow';

export interface ContactsTableProps {
    contacts: CrmContact[];
    /**
     * Признаки портала. Колонками идут ключевые (кто он и на чьей стороне),
     * остальные правятся в форме контакта.
     */
    traitFields?: ContactTraitField[];
    /** Контакты, которые сейчас сохраняются: строка бледнеет, кнопка правки недоступна. */
    busyIds?: number[];
    /**
     * Счётчики отказов сохранения по контакту. У контакта счётчик сменился: поля
     * его строки пересоздаются и показывают значения контакта; набранное, но не
     * записанное, пропадает.
     */
    resetTokens?: Record<number, number>;
    /** Изменение одного поля контакта. */
    onPatch: (contactId: number, patch: ContactDraftPatch) => void;
    /** Открыть форму контакта; без обработчика колонки действий нет. */
    onEdit?: (contact: CrmContact) => void;
}

/** Таблица контактов с правкой в ячейках: текст по blur, признаки выбором. */
export const ContactsTable = ({
    contacts,
    traitFields = [],
    busyIds = [],
    resetTokens = {},
    onPatch,
    onEdit,
}: ContactsTableProps) => {
    const columns = keyTraitFields(traitFields);

    return (
        <div className="overflow-x-auto rounded-xl border bg-card">
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead>Фамилия</TableHead>
                        <TableHead>Имя</TableHead>
                        <TableHead>Должность</TableHead>
                        <TableHead>Телефон</TableHead>
                        <TableHead>Почта</TableHead>
                        {columns.map(field => (
                            <TableHead key={field.code}>{shortFieldName(field.name)}</TableHead>
                        ))}
                        <TableHead>Источник</TableHead>
                        {onEdit ? <TableHead className="w-10" /> : null}
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {contacts.map(contact => (
                        <ContactsTableRow
                            key={`${contact.id}:${resetTokens[contact.id] ?? 0}`}
                            contact={contact}
                            traitFields={columns}
                            busy={busyIds.includes(contact.id)}
                            onPatch={onPatch}
                            onEdit={onEdit}
                        />
                    ))}
                </TableBody>
            </Table>
        </div>
    );
};
