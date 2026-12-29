import { useEffect, useRef } from 'react';

export const focusField = (fieldId: string) =>
    document.getElementById(fieldId)?.focus();

/**
 * Окно открывают из списка или иконкой, и, закрывшись, фокус оно никуда не
 * возвращает: с клавиатуры пришлось бы идти к полю с начала страницы.
 */
export const useReturnFocus = (isOpen: boolean, fieldId: string) => {
    const wasOpen = useRef(false);

    useEffect(() => {
        if (wasOpen.current && !isOpen) focusField(fieldId);
        wasOpen.current = isOpen;
    }, [isOpen, fieldId]);
};
