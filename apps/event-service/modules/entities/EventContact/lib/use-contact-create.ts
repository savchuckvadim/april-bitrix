import { useAppDispatch, useAppSelector } from '@/modules/app/lib/hooks/redux';
import { eventActions } from '@/modules/processes/event';
import { eventContactActions } from '../model/EventContactSlice';
import { saveCreatedContact } from '../model/EventContactThunk';
import { EV_CONTACT_PROP, EV_CONTACT_TYPE } from '../type/event-contact-type';

type NewContactProp = Exclude<EV_CONTACT_PROP, EV_CONTACT_PROP.ID>;

const NEW_CONTACT_PROPS: NewContactProp[] = [
    EV_CONTACT_PROP.NAME,
    EV_CONTACT_PROP.POST,
    EV_CONTACT_PROP.PHONE,
    EV_CONTACT_PROP.EMAIL,
];

/** Окно нового контакта: введённое, ошибки и действия. */
export const useContactCreate = (type: EV_CONTACT_TYPE) => {
    const dispatch = useAppDispatch();
    const { contact, error, isFetched } = useAppSelector(
        state => state.contact.creating,
    );
    const errors = useAppSelector(state => state.event.errors.current);

    const clearError = (code: NewContactProp) => {
        if (!errors[code]) return;
        dispatch(eventActions.setError({ code, value: '' }));
    };

    return {
        contact,
        errors,
        saveError: error,
        isSaving: isFetched,
        changeProp: (prop: NewContactProp, value: string) => {
            dispatch(eventContactActions.setContactProp({ type: prop, value }));
        },
        clearError,
        save: () => dispatch(saveCreatedContact(type)),
        cancel: () => {
            NEW_CONTACT_PROPS.forEach(clearError);
            dispatch(
                eventContactActions.setCreatingContact({
                    isCreating: false,
                    type: null,
                }),
            );
        },
    };
};
