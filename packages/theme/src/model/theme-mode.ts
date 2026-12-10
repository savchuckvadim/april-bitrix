/*
 * Имя темы next-themes ↔ режим. Приложения именуют тему двумя способами:
 *
 *  · простой: `light` / `dark` (`system`) — так живут kpi-sales, kpi-service,
 *    konstructor, event-sales;
 *  · составной: `<схема>-<light|dark>` (`air-dark`, `bx-light`) — так живут
 *    bitrix и admin; там голое `dark` вешало бы на <html> несуществующий
 *    класс, то есть ломало тему.
 *
 * Поэтому режим меняем только в суффиксе, сохраняя схему в имени.
 * Вынесено из ThemeToggler: тем же правилом пользуется провайдер, когда
 * схема с одним режимом возвращает себе свой режим.
 */
import type { ThemeMode } from './scheme-modes';

export const isDarkTheme = (theme: string | undefined): boolean =>
    theme === 'dark' || Boolean(theme?.endsWith('-dark'));

/** Та же тема в заданном режиме. */
export const themeWithMode = (
    theme: string | undefined,
    mode: ThemeMode,
): string => {
    if (theme?.endsWith('-dark')) return `${theme.slice(0, -5)}-${mode}`;
    if (theme?.endsWith('-light')) return `${theme.slice(0, -6)}-${mode}`;
    return mode;
};

/** Та же тема в противоположном режиме. */
export const toggledTheme = (theme: string | undefined): string =>
    themeWithMode(theme, isDarkTheme(theme) ? 'light' : 'dark');
