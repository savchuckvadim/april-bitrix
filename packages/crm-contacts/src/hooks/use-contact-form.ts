'use client';

import { useMemo, useState, type FormEvent } from 'react';
import type {
    ContactDraft,
    ContactFormErrors,
    ContactMultiValue,
} from '../model';
import {
    CREATE_CONTACT_RULES,
    EDIT_CONTACT_RULES,
    hasFormErrors,
    validateContactDraft,
} from '../lib/contact-validate.util';

type TextKey = 'lastName' | 'name' | 'secondName' | 'post' | 'comments';

const NO_ERRORS: ContactFormErrors = { name: null, phones: null, emails: null };

export interface UseContactFormParams {
    mode: 'create' | 'edit';
    /** Начальные значения. Форма держит свой черновик: смена контакта это новый экземпляр формы. */
    initial: ContactDraft;
    onSubmit: (draft: ContactDraft) => void;
}

/**
 * Черновик формы контакта: значения, ошибки и отправка. Ошибки показываются
 * после первой попытки сохранить, пока человек набирает, форма молчит.
 */
export const useContactForm = ({ mode, initial, onSubmit }: UseContactFormParams) => {
    const [draft, setDraft] = useState<ContactDraft>(initial);
    const [attempted, setAttempted] = useState(false);

    const rules = mode === 'create' ? CREATE_CONTACT_RULES : EDIT_CONTACT_RULES;
    const errors = useMemo(() => validateContactDraft(draft, rules), [draft, rules]);

    return {
        draft,
        errors: attempted ? errors : NO_ERRORS,
        /** Показывать ли подсветку ошибок в строках мультиполей. */
        showErrors: attempted,
        setText: (key: TextKey, value: string) =>
            setDraft(previous => ({ ...previous, [key]: value })),
        setPhones: (phones: ContactMultiValue[]) =>
            setDraft(previous => ({ ...previous, phones })),
        setEmails: (emails: ContactMultiValue[]) =>
            setDraft(previous => ({ ...previous, emails })),
        setTrait: (code: string, optionCode: string) =>
            setDraft(previous => ({
                ...previous,
                traits: { ...previous.traits, [code]: optionCode },
            })),
        /** Отправка формы: подсвечивает ошибки, а без них отдаёт черновик. */
        handleSubmit: (event: FormEvent) => {
            event.preventDefault();
            setAttempted(true);
            if (!hasFormErrors(errors)) onSubmit(draft);
        },
    };
};
