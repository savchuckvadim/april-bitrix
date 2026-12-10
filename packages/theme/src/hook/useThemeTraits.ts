'use client';

import { useSyncExternalStore } from 'react';
import {
    DEFAULT_THEME_TRAITS,
    type ThemeTraits,
} from '../model/theme-traits';
import {
    THEME_TRAIT_ATTRIBUTES,
    createTraitSnapshot,
} from '../model/trait-snapshot';

/*
 * Источник — data-атрибуты черт на <html>: их ставит ThemeInitScript до
 * гидратации и провайдер при смене схемы (тот же источник, что у CSS).
 * Подписка — MutationObserver только на эти атрибуты.
 */
const subscribe = (onChange: () => void): (() => void) => {
    if (typeof MutationObserver === 'undefined') return () => undefined;
    const observer = new MutationObserver(onChange);
    observer.observe(document.documentElement, {
        attributes: true,
        attributeFilter: [...THEME_TRAIT_ATTRIBUTES],
    });
    return () => observer.disconnect();
};

const getSnapshot = createTraitSnapshot(() =>
    typeof document === 'undefined' ? {} : document.documentElement.dataset,
);

const getServerSnapshot = (): ThemeTraits => DEFAULT_THEME_TRAITS;

/**
 * Черты текущей схемы для JS: то, что меняет разметку (кнопки вместо
 * радио, таблица вместо карточек, нет «Отмены»).
 *
 * Без мигания: на клиенте черты читаются сразу с <html>, не дожидаясь, пока
 * провайдер прочитает localStorage. Сервер схемы не знает и отдаёт
 * поведение классических схем — при гидратации React берёт тот же серверный
 * снимок (без предупреждения о расхождении) и сразу после неё синхронно
 * перерисовывает по клиентскому. Всё, что монтируется позже (в «Звонках» —
 * весь экран после загрузки данных), рендерится сразу с верными чертами.
 *
 * Вне провайдера и в тестах разметки (renderToStaticMarkup) — серверный
 * снимок, то есть поведение классических схем, как раньше.
 *
 * Оформление (рамки, кромки, фон фрейма) читайте не хуком, а CSS по
 * data-атрибутам <html>.
 */
export const useThemeTraits = (): ThemeTraits =>
    useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
