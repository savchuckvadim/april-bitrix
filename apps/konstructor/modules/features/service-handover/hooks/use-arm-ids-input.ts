'use client';

import { useState, type ClipboardEvent, type KeyboardEvent } from 'react';
import { addArmIds, hasArmIdSeparator } from '../lib/arm-ids.util';

/**
 * Ввод списка id: Enter, разделитель или уход с поля добавляют введённое в
 * список, вставка нескольких id раскладывается сразу.
 */
export const useArmIdsInput = (ids: readonly string[], onChange: (ids: string[]) => void) => {
    const [draft, setDraft] = useState('');

    const add = (text: string) => {
        setDraft('');
        if (text.trim()) onChange(addArmIds(ids, text));
    };

    return {
        draft,
        change: (text: string) => (hasArmIdSeparator(text) ? add(text) : setDraft(text)),
        commit: () => add(draft),
        onKeyDown: (event: KeyboardEvent<HTMLInputElement>) => {
            if (event.key !== 'Enter') return;
            event.preventDefault();
            add(draft);
        },
        // однострочное поле склеивает вставленные строки: разбираем текст до него
        onPaste: (event: ClipboardEvent<HTMLInputElement>) => {
            const text = event.clipboardData.getData('text');
            if (!hasArmIdSeparator(text)) return;
            event.preventDefault();
            add(draft + text);
        },
        remove: (id: string) => onChange(ids.filter(item => item !== id)),
    };
};
