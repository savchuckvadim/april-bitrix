'use client';

import { useState } from 'react';
import { russianApiErrorText } from '@/modules/entities/pbx/lib/api-error-text';
import { APP_WIDGETS_ERROR_TEXT } from '../../consts/app-widgets-errors.const';
import type {
    AppWidget,
    UpdateWidgetPayload,
    WidgetDraft,
    WidgetField,
} from '../../model';
import {
    adminFields,
    fieldErrors,
    payloadFields,
    resetPayload,
    savePayload,
    widgetValues,
    withoutFields,
} from '../view/widget-form.view';
import { useSaveWidget } from './use-app-widgets';

/**
 * Форма одного виджета. Хранит только то, что человек поменял, остальное
 * берёт из свежих данных: перечитывание списка после сохранения соседнего
 * виджета несохранённый ввод не трогает.
 */
export const useWidgetForm = (widget: AppWidget) => {
    const [draft, setDraft] = useState<WidgetDraft>({});
    const [error, setError] = useState<string | null>(null);
    // Копится до ухода со страницы: сохранили места, потом название —
    // «обновить виджеты» всё ещё нужно.
    const [savedFields, setSavedFields] = useState<readonly WidgetField[]>([]);
    const save = useSaveWidget();

    const values = widgetValues(widget, draft);
    const errors = fieldErrors(values);
    const payload = savePayload(widget, draft);

    const change = (patch: WidgetDraft) => {
        setDraft(prev => ({ ...prev, ...patch }));
        setError(null);
    };

    const send = (body: UpdateWidgetPayload) => {
        const fields = payloadFields(body);
        setError(null);
        save.mutate(
            { code: widget.code, payload: body },
            {
                onSuccess: () => {
                    setDraft(prev => withoutFields(prev, fields));
                    setSavedFields(prev => [...prev, ...fields]);
                },
                onError: failure =>
                    setError(
                        russianApiErrorText(failure, APP_WIDGETS_ERROR_TEXT),
                    ),
            },
        );
    };

    return {
        values,
        errors,
        /** Отказ сервера; введённое при этом остаётся. */
        error,
        savedFields,
        isBusy: save.isPending,
        canSave:
            payloadFields(payload).length > 0 &&
            Object.keys(errors).length === 0,
        canReset: adminFields(widget).length > 0,
        change,
        submit: () => send(payload),
        reset: () => send(resetPayload(widget)),
    };
};

export type WidgetFormState = ReturnType<typeof useWidgetForm>;
