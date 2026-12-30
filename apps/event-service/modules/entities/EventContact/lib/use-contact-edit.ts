import { useState } from 'react';
import { useAppDispatch } from '@/modules/app/lib/hooks/redux';
import { updateContact } from '../model/update-contact';
import type { PBXContactStateItem } from '../type/pbx-contact-type';
import {
    getContactDraft,
    getDraftErrors,
    type ContactDraft,
    type ContactDraftErrors,
} from './contact-edit';

/**
 * Окно правки. Введённое живёт здесь, а не в сторе: отмена не меняет контакт,
 * а в отчёт не уходит то, чего нет в Битриксе.
 */
export const useContactEdit = (
    contact: PBXContactStateItem,
    onSaved: () => void,
) => {
    const dispatch = useAppDispatch();
    const [draft, setDraft] = useState(() => getContactDraft(contact));
    const [isChecked, setIsChecked] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [saveError, setSaveError] = useState('');

    // До первого «Сохранить» не ругаемся, после — ошибка гаснет сама,
    // как только поле исправили.
    const errors: ContactDraftErrors = isChecked
        ? getDraftErrors(contact, draft)
        : {};

    const save = async () => {
        setIsChecked(true);
        if (Object.values(getDraftErrors(contact, draft)).some(Boolean)) return;

        setIsSaving(true);
        setSaveError('');
        const error = await dispatch(updateContact(contact, draft));
        setIsSaving(false);
        setSaveError(error);
        if (!error) onSaved();
    };

    return {
        draft,
        errors,
        saveError,
        isSaving,
        change: (prop: keyof ContactDraft, value: string) =>
            setDraft(current => ({ ...current, [prop]: value })),
        save,
    };
};
