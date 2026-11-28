'use client';

import { Mail, Pencil, Phone } from 'lucide-react';
import { Button } from '@workspace/ui/components/button';
import { cn } from '@workspace/ui/lib/utils';
import type { ContactTraitField, CrmContact } from '../model';
import { contactDisplayName, contactInitials } from '../lib/contact-name.util';
import { keyTraitFields, traitsProgress } from '../lib/contact-trait-view.util';
import { emailHref, multiTypeLabel, phoneHref } from '../lib/contact-view.util';
import { ContactOriginBadge } from './ContactOriginBadge';
import { ContactTraitsStrip } from './ContactTraitsStrip';

export interface ContactCardProps {
    contact: CrmContact;
    /** Признаки портала: ключевые рисуются полосками, остальные считаются в подписи. */
    traitFields?: ContactTraitField[];
    /** Открыть правку; без обработчика кнопки нет. */
    onEdit?: (contact: CrmContact) => void;
    className?: string;
}

/** Карточка контакта: имя, должность, телефоны, почта, комментарий, ключевые признаки. */
export const ContactCard = ({ contact, traitFields = [], onEdit, className }: ContactCardProps) => {
    const progress = traitsProgress(contact, traitFields);
    const keyFields = keyTraitFields(traitFields);

    return (
        <article
            className={cn(
                'flex min-w-0 flex-col gap-3 rounded-xl border bg-card p-4 text-card-foreground shadow-xs',
                className,
            )}
        >
            <header className="flex items-start gap-3">
                <span
                    aria-hidden
                    className="flex size-10 shrink-0 items-center justify-center rounded-full bg-muted text-sm font-semibold text-muted-foreground"
                >
                    {contactInitials(contact)}
                </span>
                <div className="flex min-w-0 flex-1 flex-col">
                    <h3 className="truncate text-sm font-semibold">{contactDisplayName(contact)}</h3>
                    <p className="truncate text-xs text-muted-foreground">
                        {contact.post || 'Должность не указана'}
                    </p>
                </div>
                <ContactOriginBadge origin={contact.origin} />
                {onEdit ? (
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="-my-1 -mr-1 size-8"
                        aria-label={`Править контакт ${contactDisplayName(contact)}`}
                        onClick={() => onEdit(contact)}
                    >
                        <Pencil aria-hidden />
                    </Button>
                ) : null}
            </header>

            <ul className="flex flex-col gap-1 text-sm">
                {contact.phones.map(phone => (
                    <li key={phone.id ?? phone.value} className="flex items-center gap-2">
                        <Phone aria-hidden className="size-3.5 shrink-0 text-muted-foreground" />
                        <a href={phoneHref(phone.value)} className="truncate hover:underline">
                            {phone.value}
                        </a>
                        <span className="text-xs text-muted-foreground">
                            {multiTypeLabel('phone', phone.type)}
                        </span>
                    </li>
                ))}
                {contact.emails.map(email => (
                    <li key={email.id ?? email.value} className="flex items-center gap-2">
                        <Mail aria-hidden className="size-3.5 shrink-0 text-muted-foreground" />
                        <a href={emailHref(email.value)} className="truncate hover:underline">
                            {email.value}
                        </a>
                    </li>
                ))}
                {!contact.phones.length && !contact.emails.length ? (
                    <li className="text-xs text-muted-foreground">Телефона и почты нет</li>
                ) : null}
            </ul>

            {contact.comments ? (
                <p className="line-clamp-2 text-xs text-muted-foreground">{contact.comments}</p>
            ) : null}

            {keyFields.length ? <ContactTraitsStrip fields={keyFields} traits={contact.traits} /> : null}
            {progress.total ? (
                <p className="text-xs text-muted-foreground">
                    Признаки: {progress.filled} из {progress.total}
                </p>
            ) : null}
        </article>
    );
};
