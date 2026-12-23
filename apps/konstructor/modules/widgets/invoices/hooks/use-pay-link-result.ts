'use client';

import { useRef } from 'react';

/** Во фрейме Битрикса запись в буфер закрыта: ссылку копирует сам менеджер. */
export const PAY_LINK_COPY_HINT = 'Нажмите на ссылку, чтобы выделить её, и скопируйте: Ctrl+C';

/**
 * Готовая ссылка в поле для чтения: по фокусу и клику выделяется целиком
 * (видимое поле в окне: временное поле вне диалога теряет выделение).
 */
export const usePayLinkResult = () => {
    const inputRef = useRef<HTMLInputElement>(null);
    const select = () => inputRef.current?.select();

    return { inputRef, select, hint: PAY_LINK_COPY_HINT };
};
