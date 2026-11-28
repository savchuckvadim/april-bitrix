'use client';

import { UsersRound } from 'lucide-react';
import { EmptyState } from '@workspace/april-ui/feedback';
import type { ContactTraitField, CrmContact } from '../model';
import { ContactCard } from './ContactCard';

export interface ContactCardsGridProps {
    contacts: CrmContact[];
    traitFields?: ContactTraitField[];
    onEdit?: (contact: CrmContact) => void;
    /** Что написать, когда контактов нет. */
    emptyText?: string;
}

/** Сетка карточек контактов; пустой список показывает пояснение. */
export const ContactCardsGrid = ({
    contacts,
    traitFields,
    onEdit,
    emptyText = 'Контактов пока нет',
}: ContactCardsGridProps) => {
    if (!contacts.length) {
        return <EmptyState layout="section" icon={UsersRound} title={emptyText} />;
    }

    return (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
            {contacts.map(contact => (
                <ContactCard
                    key={contact.id}
                    contact={contact}
                    traitFields={traitFields}
                    onEdit={onEdit}
                />
            ))}
        </div>
    );
};
