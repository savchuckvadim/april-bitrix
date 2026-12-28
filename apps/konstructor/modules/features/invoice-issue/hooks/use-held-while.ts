'use client';

import { useEffect, useRef } from 'react';

/**
 * Пока `isHeld`, отдаёт значение последнего рендера до него. Форма счёта держит
 * так подписи и блоки у кнопок: запись сборки и создание сделки меняют план
 * формы на ходу, и кнопка под курсором прыгала бы.
 */
export const useHeldWhile = <T>(value: T, isHeld: boolean): T => {
    const lastRef = useRef(value);
    useEffect(() => {
        if (!isHeld) lastRef.current = value;
    });
    return isHeld ? lastRef.current : value;
};
