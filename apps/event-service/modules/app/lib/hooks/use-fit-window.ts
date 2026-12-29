'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { Bitrix } from '@workspace/bitrix';
import { APP_DISPLAY_MODE } from '../../types/app/app-type';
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
 * Только она: приложение там стоит внутри чужой страницы, и без подгонки
 * выходит прокрутка внутри прокрутки. Дело в таймлайне занимает весь экран —
 * подгонка схлопнула бы окно, а у вкладки карточки CRM высота своя
 * (`useSmallFrame`).
 *
 * Следим за высотой документа, а не меряем один раз после перехода: страница
 * растёт и потом — пришли данные, раскрыли секцию, добавили строк в комментарий.
 */
export const useFitWindow = (): boolean => {
    const pathname = usePathname();
    const mode = useAppSelector(state => state.app.display.mode);
    const isSelfSized = mode === APP_DISPLAY_MODE.TASK;

    useEffect(() => {
        if (!isSelfSized) return;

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
    }, [pathname, isSelfSized]);

    return isSelfSized;
};
