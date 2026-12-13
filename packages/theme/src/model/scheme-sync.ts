/*
 * Схема между окнами одного адреса.
 *
 * Все наши приложения одного домена (вкладки, слайдеры Битрикса, админка в
 * нескольких вкладках) делят localStorage: тему (`theme`, её синхронизирует
 * next-themes по событию storage) и схему (`color-scheme`). Схему раньше
 * никто между окнами не синхронизировал — окно помнило ту, что была при его
 * открытии. Отсюда бесконечное перетягивание (13.12.2026): в одном окне
 * уходят с «Чёрной» на розовую и возвращают светлую тему, а соседнее окно,
 * всё ещё думающее, что стоит «Чёрная» (только тёмная), видит светлую тему и
 * тут же ставит тёмную; первое возвращает светлую — и так по кругу, экран
 * перерисовывается без остановки, светлую включить нельзя.
 *
 * Правило: схема, выбранная в соседнем окне, — главная. Окно принимает её,
 * а не навязывает теме режим своей устаревшей схемы.
 *
 * Модуль серверный и без DOM: его читает инлайн-скрипт (init-code.ts).
 */
import { ColorSchemes, type ColorScheme } from './color-schemes';

/** Ключ выбранной схемы в localStorage (провайдер и инлайн-скрипт). */
export const COLOR_SCHEME_STORAGE_KEY = 'color-scheme';

/** Значение хранилища → схема; пусто или незнакомое значение → null. */
export const parseStoredScheme = (raw: string | null): ColorScheme | null =>
    raw !== null && (ColorSchemes as readonly string[]).includes(raw)
        ? (raw as ColorScheme)
        : null;

/**
 * Схема, которую уже выбрали в другом окне: в хранилище стоит другая, чем у
 * этого окна, — её и нужно принять. Совпадает или в хранилище мусор — null.
 */
export const schemeChangedElsewhere = (
    current: ColorScheme,
    stored: string | null,
): ColorScheme | null => {
    const parsed = parseStoredScheme(stored);
    return parsed !== null && parsed !== current ? parsed : null;
};
