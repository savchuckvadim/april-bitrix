import { useMemo, useState } from 'react';
import { useAppDispatch, useAppSelector } from '@/modules/app/lib/hooks/redux';
import { eventContactActions } from '../model/EventContactSlice';
import { EV_CONTACT_TYPE } from '../type/event-contact-type';
import type { PBXContactStateItem } from '../type/pbx-contact-type';
import { getContactOptions } from './contact-view';
import { focusField, useReturnFocus } from './use-return-focus';

/** Контакт отчёта или плана: из кого выбрать, кто выбран и что с ним сделать. */
export const useContactField = (type: EV_CONTACT_TYPE) => {
    const dispatch = useAppDispatch();
    const contacts = useAppSelector(state => state.contact.contacts);
    const current = useAppSelector(state => state.contact.current[type]);
    const isCreating = useAppSelector(
        ({ contact }) => contact.isCreating && contact.creating.type === type,
    );
    /** Контакт, с которым открыли окно правки; null — окна нет. */
    const [edited, setEdited] = useState<PBXContactStateItem | null>(null);
    const options = useMemo(() => getContactOptions(contacts), [contacts]);

    const fieldId = `contact-${type}`;
    useReturnFocus(isCreating || Boolean(edited), fieldId);

    const setCurrent = (contactId: number | null) =>
        dispatch(eventContactActions.setCurrentContact({ type, contactId }));

    return {
        fieldId,
        options,
        current,
        edited,
        isCreating,
        select: (id: string) => setCurrent(Number(id)),
        remove: () => {
            setCurrent(null);
            // Иконка «убрать» исчезает вместе с контактом, а с ней и фокус.
            focusField(fieldId);
        },
        openCreate: () =>
            dispatch(
                eventContactActions.setCreatingContact({
                    isCreating: true,
                    type,
                }),
            ),
        openEdit: () => setEdited(current),
        closeEdit: () => setEdited(null),
    };
};
