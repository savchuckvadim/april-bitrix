'use client';

import { useCallback, useRef } from 'react';
import { insertPictureTag } from '../../../lib/insert-picture-tag.util';
import type { OfferPdfTextPicture } from '../../../model/types';

type TextFieldElement = HTMLInputElement | HTMLTextAreaElement;

/**
 * Вставка картинки в текстовое поле. Место берётся у самого поля: курсор в нём
 * помнит и после ухода фокуса, а набранный текст к открытию окна уже записан.
 * В поле ещё не заходили — картинка встаёт в конец текста.
 */
export const usePictureTextField = (onCommit: (value: string) => void) => {
    const elementRef = useRef<TextFieldElement | null>(null);
    const visitedRef = useRef(false);
    /** Куда вернуть курсор, когда окно закроется; null — картинку не выбрали */
    const caretRef = useRef<number | null>(null);

    const fieldRef = useCallback((element: TextFieldElement | null) => {
        elementRef.current = element;
    }, []);

    const handleFocus = useCallback(() => {
        visitedRef.current = true;
    }, []);

    const insert = useCallback(
        (picture: OfferPdfTextPicture) => {
            const field = elementRef.current;
            if (!field) return;
            const end = field.value.length;
            const place = visitedRef.current ? (field.selectionEnd ?? end) : end;
            const { text, caret } = insertPictureTag(field.value, place, picture.tag);
            caretRef.current = caret;
            onCommit(text);
        },
        [onCommit],
    );

    /** Окно закрылось: после выбора фокус уходит в поле, без выбора остаётся на кнопке */
    const handleCloseAutoFocus = useCallback((event: Event) => {
        const field = elementRef.current;
        const caret = caretRef.current;
        caretRef.current = null;
        if (!field || caret === null) return;
        event.preventDefault();
        field.focus();
        field.setSelectionRange(caret, caret);
    }, []);

    return { fieldRef, handleFocus, insert, handleCloseAutoFocus };
};
