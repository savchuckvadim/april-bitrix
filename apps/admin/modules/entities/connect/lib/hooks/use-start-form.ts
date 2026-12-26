'use client';

import { useState } from 'react';
import type {
    StartClientMode,
    StartConnectionResult,
    StartField,
    StartForm,
    StartFormErrors,
    StartTextField,
} from '../../model';
import { startServerError } from '../start-errors';
import { startPayload, validateStartForm } from '../start-form';
import { useStartConnection } from './use-start-connection';

const withError = (
    errors: StartFormErrors,
    field: StartField,
    text: string | undefined,
): StartFormErrors => ({ ...errors, [field]: text });

/**
 * Форма «организация, портал, владелец»: значения, ошибки полей и отправка.
 *
 * initial — с чем форма открывается, дальше значения живут в ней.
 */
export const useStartForm = (
    initial: StartForm,
    onStarted: (result: StartConnectionResult) => void,
) => {
    const [form, setForm] = useState<StartForm>(initial);
    const [errors, setErrors] = useState<StartFormErrors>({});
    const [formError, setFormError] = useState<string | null>(null);
    const start = useStartConnection(onStarted);

    /** Меняет поле и снимает его ошибку: она относилась к прошлому вводу. */
    const change = (patch: Partial<StartForm>, field: StartField) => {
        setForm(prev => ({ ...prev, ...patch }));
        setErrors(prev => withError(prev, field, undefined));
        setFormError(null);
    };

    const changeText = (field: StartTextField, value: string) => {
        const patch: Partial<Record<StartTextField, string>> = {};
        patch[field] = value;
        change(patch, field);
    };

    /** Меняет состав полей — прежние ошибки к нему не относятся. */
    const switchTo = (patch: Partial<StartForm>) => {
        setForm(prev => ({ ...prev, ...patch }));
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
                const { field, text } = startServerError(error, form);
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
        changeText,
        setMode: (mode: StartClientMode) => switchTo({ mode }),
        setWithOwner: (withOwner: boolean) => switchTo({ withOwner }),
        submit,
        // Уже заведено — ждём, пока форму сменит итог; второй раз не отправляем.
        isBusy: start.isPending || start.isSuccess,
    };
};

export type StartFormState = ReturnType<typeof useStartForm>;
