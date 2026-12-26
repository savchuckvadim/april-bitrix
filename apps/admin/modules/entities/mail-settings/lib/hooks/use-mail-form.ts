'use client';

import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { russianApiErrorText } from '@/modules/entities/pbx/lib/api-error-text';
import {
    MAIL_ERROR_TEXT,
    MAIL_FORM_TEXT,
    MAIL_SETTINGS_KEY,
} from '../../consts/mail-settings.const';
import type { MailForm, MailFormErrors, MailFormField, MailSettingsStatus } from '../../model';
import { MailSettingsHelper } from '../api/mail-settings-helper';
import {
    isMailFormDirty,
    isMailPasswordMissing,
    mailFormFromStatus,
    mailPasswordRule,
    mailPayload,
    validateMailForm,
} from '../view/mail-form';

const helper = new MailSettingsHelper();

/**
 * Форма почты. Пока правок нет, показывает то, что действует. Пароль живёт
 * только здесь: в переменные и ошибку мутации (кэш запросов) не попадает.
 */
export const useMailForm = (status: MailSettingsStatus) => {
    const qc = useQueryClient();
    const [draft, setDraft] = useState<MailForm | null>(null);
    const [errors, setErrors] = useState<MailFormErrors>({});
    const form = draft ?? mailFormFromStatus(status);

    const clear = () => {
        setDraft(null);
        setErrors({});
    };

    const save = useMutation({
        mutationFn: async () => {
            try {
                return await helper.save(mailPayload(form));
            } catch (error) {
                // Ошибка axios несёт тело запроса с паролем — оставляем только текст.
                throw new Error(russianApiErrorText(error, MAIL_ERROR_TEXT));
            }
        },
        onSuccess: (saved) => {
            qc.setQueryData(MAIL_SETTINGS_KEY, saved);
            clear();
            toast.success(MAIL_FORM_TEXT.saved);
        },
    });

    return {
        form,
        errors,
        passwordRule: mailPasswordRule(form, status),
        passwordMissing: isMailPasswordMissing(form, status),
        dirty: isMailFormDirty(form, status),
        saving: save.isPending,
        serverError: save.error?.message ?? null,
        setField: (field: MailFormField, value: string) => {
            setDraft({ ...form, [field]: value });
            setErrors((current) => ({ ...current, [field]: undefined }));
            save.reset();
        },
        submit: () => {
            const found = validateMailForm(form);
            setErrors(found);
            if (Object.keys(found).length === 0) save.mutate();
        },
        clear,
    };
};

export type MailFormState = ReturnType<typeof useMailForm>;
