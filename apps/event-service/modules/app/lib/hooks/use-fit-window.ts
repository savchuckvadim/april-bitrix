'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { Bitrix } from '@workspace/bitrix';
import { shouldFitFrame } from '../placement/frame-fit';
import { getOpenedPlace } from '../placement/opened-place';
import { FRAME_MIN_HEIGHT } from './frame-size';
import { useAppSelector } from './redux';

/**
 * Пауза перед подгонкой: меньше — дёргаем фрейм на каждый кадр раскрытия
 * секции, больше — заметна ступенька.
 */
const FIT_DEBOUNCE_MS = 120;

/**
 * Вкладка задачи: содержимое течёт, фрейм растёт за ним. Возвращает, включён
 * ли этот режим.
 *
 * Следим за высотой документа, а не меряем один раз после перехода: страница
 * растёт и потом — пришли данные, раскрыли секцию, добавили строк в комментарий.
 */
export const useFitWindow = (): boolean => {
    const pathname = usePathname();
    const initialized = useAppSelector(state => state.app.initialized);
    const isSelfSized = shouldFitFrame(getOpenedPlace());

    useEffect(() => {
        if (!initialized || !isSelfSized) return;

        let timer: ReturnType<typeof setTimeout> | undefined;

        const fit = () => {
            Bitrix.getService().api.resizeToContent(
                document.documentElement,
                FRAME_MIN_HEIGHT,
            );
        };

        const scheduleFit = () => {
            clearTimeout(timer);
            timer = setTimeout(fit, FIT_DEBOUNCE_MS);
        };

        // Первый замер — в следующем кадре, когда новая страница уже на месте.
        const frame = requestAnimationFrame(scheduleFit);

        const observer = new ResizeObserver(scheduleFit);
        observer.observe(document.documentElement);
        observer.observe(document.body);

        return () => {
            cancelAnimationFrame(frame);
            clearTimeout(timer);
            observer.disconnect();
        };
    }, [pathname, initialized, isSelfSized]);

    return isSelfSized;
};
