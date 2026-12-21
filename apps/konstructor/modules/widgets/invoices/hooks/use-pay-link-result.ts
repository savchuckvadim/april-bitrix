'use client';

import { useRef, useState } from 'react';

/** Честная подсказка: во фрейме Битрикса запись в буфер часто закрыта, итог копирования неизвестен. */
export const PAY_LINK_SELECTED_HINT = 'Ссылка выделена — если не вставилась, нажмите Ctrl+C';

/**
 * Копирование готовой ссылки. Выделяется видимое поле в окне (временное поле
 * вне диалога теряет выделение), затем идёт попытка записи в буфер. Итог
 * записи не проверить, поэтому менеджер всегда видит подсказку про Ctrl+C.
 */
export const usePayLinkResult = (payUrl: string) => {
    const inputRef = useRef<HTMLInputElement>(null);
    const [hintShown, setHintShown] = useState(false);

    const select = () => inputRef.current?.select();

    const copy = () => {
        select();
        setHintShown(true);
        void navigator.clipboard?.writeText(payUrl).catch(() => undefined);
    };

    return { inputRef, select, copy, hint: hintShown ? PAY_LINK_SELECTED_HINT : null };
};
