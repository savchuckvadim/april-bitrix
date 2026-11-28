'use client';

import { Pencil } from 'lucide-react';
import { Button } from '@workspace/ui/components/button';
import { TableCell, TableRow } from '@workspace/ui/components/table';
import type { ContactDraftPatch, ContactTraitField, CrmContact } from '../model';
import { useContactsTableRow } from '../hooks/use-contacts-table-row';
import { contactDisplayName } from '../lib/contact-name.util';
import { filledCount, primaryValue } from '../lib/multi-value.util';
import { isValidEmail, isValidPhone } from '../lib/contact-validate.util';
import { extraCountLabel } from '../lib/contact-view.util';
import { ContactOriginBadge } from './ContactOriginBadge';
import { ContactTextCell } from './ContactTextCell';
import { ContactTraitCell } from './ContactTraitCell';

export interface ContactsTableRowProps {
    contact: CrmContact;
    /** Признаки, которые идут колонками. */
    traitFields: ContactTraitField[];
    /** Строка сохраняется: бледнеет, кнопка правки недоступна. Поля остаются доступными, чтобы можно было идти по ячейкам. */
    busy?: boolean;
    onPatch: (contactId: number, patch: ContactDraftPatch) => void;
    onEdit?: (contact: CrmContact) => void;
}

/** Строка таблицы контактов. */
export const ContactsTableRow = ({ contact, traitFields, busy, onPatch, onEdit }: ContactsTableRowProps) => {
    const row = useContactsTableRow({ contact, onPatch });
    const morePhones = extraCountLabel(filledCount(contact.phones));
    const moreEmails = extraCountLabel(filledCount(contact.emails));

    return (
        <TableRow aria-busy={busy || undefined} className={busy ? 'opacity-70' : undefined}>
            <TableCell>
                <ContactTextCell
                    value={contact.lastName}
                    ariaLabel="Фамилия"
                    placeholder="Фамилия"
                    onCommit={row.setLastName}
                />
            </TableCell>
            <TableCell>
                <ContactTextCell
                    value={contact.name}
                    ariaLabel="Имя"
                    placeholder="Имя"
                    onCommit={row.setName}
                />
            </TableCell>
            <TableCell>
                <ContactTextCell
                    value={contact.post}
                    ariaLabel="Должность"
                    placeholder="Должность"
                    onCommit={row.setPost}
                />
            </TableCell>
            <TableCell>
                <ContactTextCell
                    value={primaryValue(contact.phones)}
                    ariaLabel="Телефон"
                    placeholder="Телефон"
                    inputMode="tel"
                    isValid={isValidPhone}
                    onCommit={row.setPhone}
                    extra={
                        morePhones ? (
                            <span className="text-xs text-muted-foreground" title="Остальные номера правятся в карточке контакта">
                                {morePhones}
                            </span>
                        ) : null
                    }
                />
            </TableCell>
            <TableCell>
                <ContactTextCell
                    value={primaryValue(contact.emails)}
                    ariaLabel="Почта"
                    placeholder="Почта"
                    inputMode="email"
                    isValid={isValidEmail}
                    onCommit={row.setEmail}
                    extra={
                        moreEmails ? (
                            <span className="text-xs text-muted-foreground" title="Остальные адреса правятся в карточке контакта">
                                {moreEmails}
                            </span>
                        ) : null
                    }
                />
            </TableCell>
            {traitFields.map(field => (
                <TableCell key={field.code}>
                    <ContactTraitCell
                        field={field}
                        value={contact.traits[field.code]}
                        onChange={optionCode => row.setTrait(field.code, optionCode)}
                    />
                </TableCell>
            ))}
            <TableCell>
                <ContactOriginBadge origin={contact.origin} />
            </TableCell>
            {onEdit ? (
                <TableCell className="w-10">
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-7"
                        aria-label={`Править контакт ${contactDisplayName(contact)}`}
                        disabled={busy}
                        onClick={() => onEdit(contact)}
                    >
                        <Pencil aria-hidden />
                    </Button>
                </TableCell>
            ) : null}
        </TableRow>
    );
};
