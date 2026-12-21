'use client';

import { useSyncExternalStore } from 'react';

/** Уже брейкпоинта lg Tailwind (64rem): колонка итога встаёт под основную */
const QUERY = '(max-width: 63.999rem)';

const subscribe = (onChange: () => void): (() => void) => {
    if (typeof window === 'undefined' || !window.matchMedia) return () => {};
    const query = window.matchMedia(QUERY);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
};

const getSnapshot = (): boolean =>
    typeof window !== 'undefined' && Boolean(window.matchMedia) && window.matchMedia(QUERY).matches;

/**
 * Окно уже lg. Подписка на matchMedia через useSyncExternalStore: значение
 * известно с первого клиентского кадра, поэтому вход на экран выбора комплекта
 * не мигает тонкими шапкой и степпером. Сервер и гидратация видят false.
 * Один источник для всей оболочки (шапка, степпер).
 */
export const useNarrowViewport = (): boolean => useSyncExternalStore(subscribe, getSnapshot, () => false);
