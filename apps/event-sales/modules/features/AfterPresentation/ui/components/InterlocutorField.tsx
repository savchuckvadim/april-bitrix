'use client';

import { FC } from 'react';
import { useAppDispatch, useAppSelector } from '@/modules/app/lib/hooks/redux';
import {
    contactName,
    EV_CONTACT_TYPE,
    eventContactActions,
} from '@/modules/entities/EventContact';
import { useOpenEntityCard } from '@/modules/entities/RelatedCrm/lib/hooks/use-open-entity-card';
import { RELATED_ENTITY_TYPE } from '@/modules/entities/RelatedCrm/model';
import {
    InterlocutorFieldView,
    type InterlocutorFieldViewProps,
} from './InterlocutorFieldView';

type InterlocutorFieldProps = Omit<
    InterlocutorFieldViewProps,
    'contact' | 'onOpenContact' | 'onCreateContact'
>;

/**
 * «Собеседник» со стором: контакт «С кем говорили», открытие его карточки
 * слайдером Битрикса и быстрое создание контакта — те же, что в «Звонках».
 */
export const InterlocutorField: FC<InterlocutorFieldProps> = props => {
    const dispatch = useAppDispatch();
    const contact = useAppSelector(s => s.contact.current.report) ?? null;
    const openCard = useOpenEntityCard();
    const contactId = Number(contact?.ID);
    const canOpen = Number.isFinite(contactId) && contactId > 0;

    return (
        <InterlocutorFieldView
            {...props}
            contact={
                contact
                    ? {
                          name: contactName(contact),
                          post:
                              typeof contact.POST === 'string'
                                  ? contact.POST.trim()
                                  : '',
                      }
                    : null
            }
            onOpenContact={
                contact && canOpen
                    ? () =>
                          void openCard(RELATED_ENTITY_TYPE.CONTACT, contactId)
                    : undefined
            }
            onCreateContact={() =>
                dispatch(
                    eventContactActions.setCreatingContact({
                        isCreating: true,
                        type: EV_CONTACT_TYPE.REPORT,
                    }),
                )
            }
        />
    );
};
