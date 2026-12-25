'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { connectPortalHref } from '../../consts/connect-routes.const';
import type {
    StartClientMode,
    StartField,
    StartForm,
    StartFormErrors,
} from '../../model';
import {
    initialStartForm,
    startPayload,
    startServerError,
    validateStartForm,
} from '../start-form';
import { useStartConnection } from './use-start-connection';

/** Организация выбирается на первом шаге, поэтому дальше — владелец. */
const NEXT_STEP = 'owner';

const withError = (
    errors: StartFormErrors,
    field: StartField,
    text: string | undefined,
): StartFormErrors => ({ ...errors, [field]: text });

/** Форма «Новое подключение»: значения, ошибки полей и отправка. */
export const useStartForm = (clientId: number | null) => {
    const router = useRouter();
    const [form, setForm] = useState<StartForm>(() =>
        initialStartForm(clientId),
    );
    const [errors, setErrors] = useState<StartFormErrors>({});
    const [formError, setFormError] = useState<string | null>(null);
    const start = useStartConnection(result =>
        router.push(connectPortalHref(result.portalId, NEXT_STEP)),
    );

    /** Меняет поле и снимает его ошибку: она относилась к прошлому вводу. */
    const change = (patch: Partial<StartForm>, field: StartField) => {
        setForm(prev => ({ ...prev, ...patch }));
        setErrors(prev => withError(prev, field, undefined));
        setFormError(null);
    };

    const setMode = (mode: StartClientMode) => {
        setForm(prev => ({ ...prev, mode }));
        setErrors({});
        setFormError(null);
    };

    const submit = () => {
        const found = validateStartForm(form);
        setErrors(found);
        setFormError(null);
        if (Object.keys(found).length > 0) return;
        start.mutate(startPayload(form), {
            onError: error => {
                const { field, text } = startServerError(error, form.mode);
                if (field) setErrors(withError({}, field, text));
                else setFormError(text);
            },
        });
    };

    return {
        form,
        errors,
        formError,
        change,
        setMode,
        submit,
        // Портал заведён — ждём перехода в мастер, второй раз не отправляем.
        isBusy: start.isPending || start.isSuccess,
    };
};

export type StartFormState = ReturnType<typeof useStartForm>;
