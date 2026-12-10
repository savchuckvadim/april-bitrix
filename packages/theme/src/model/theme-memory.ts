/*
 * Память темы пользователя на время схемы со своим режимом.
 *
 * «Чёрная» (только тёмная) и «Социопат» (открывается тёмной) переводят тему
 * next-themes в тёмную. Без памяти тема так и оставалась тёмной после ухода
 * на любую другую схему, а `system` превращался в явное `dark` навсегда.
 * Поэтому перед первой принудительной сменой режима прежняя тема (как есть,
 * в том числе `system` или составная `air-light`) кладётся в localStorage,
 * а при переходе на схему без своего режима — возвращается и забывается.
 *
 * Явный выбор режима переключателем солнце/луна память стирает: пользователь
 * решил сам, возвращать нечего.
 *
 * Тот же ключ читает инлайн-скрипт (init-code.ts): первый кадр после
 * перезагрузки рисуется уже возвращённой темой.
 *
 * Модуль серверный и без DOM: решение — чистая функция.
 */
import type { ColorScheme } from './color-schemes';
import {
    forcedSchemeMode,
    preferredSchemeMode,
    type ThemeMode,
} from './scheme-modes';
import { isDarkTheme, themeWithMode } from './theme-mode';

export const THEME_BEFORE_SCHEME_STORAGE_KEY = 'theme-before-scheme';

/**
 * Когда решаем:
 *  · select — пользователь выбрал схему в палитре: действует и «открывается
 *    тёмной» (initial), и «только тёмная» (only);
 *  · sync — схема уже стоит (загрузка, тема поменялась извне): режим
 *    навязывает только «только тёмная», иначе переключатель у «Социопата» не
 *    дал бы выбрать светлую.
 */
export type SchemeThemeReason = 'select' | 'sync';

export interface SchemeThemeInput {
    scheme: ColorScheme;
    /** Текущая тема next-themes как есть (`light`, `system`, `air-dark`). */
    theme: string | undefined;
    /** Запомненная тема (localStorage) или null. */
    saved: string | null;
    reason: SchemeThemeReason;
}

export interface SchemeThemePlan {
    /** Поставить эту тему next-themes. */
    setTheme?: string;
    /** Запомнить эту тему (перед принудительной сменой режима). */
    save?: string;
    /** Стереть память (тема возвращена). */
    clear?: boolean;
}

/** Режим темы так же, как его понимает провайдер (`system` — светлый). */
const themeMode = (theme: string | undefined): ThemeMode =>
    isDarkTheme(theme) ? 'dark' : 'light';

export const planSchemeTheme = ({
    scheme,
    theme,
    saved,
    reason,
}: SchemeThemeInput): SchemeThemePlan => {
    const own =
        reason === 'select'
            ? preferredSchemeMode(scheme)
            : forcedSchemeMode(scheme);

    if (own) {
        if (themeMode(theme) === own) return {};
        return {
            setTheme: themeWithMode(theme, own),
            // Помним самую первую тему: «Чёрная» → «Социопат» не должны
            // перезаписать её уже навязанной тёмной.
            ...(saved === null && theme !== undefined ? { save: theme } : {}),
        };
    }

    // У схемы своего режима нет. У «Социопата» при sync сюда не попадаем
    // за возвратом: его тему (в т. ч. выбранную светлую) не трогаем.
    if (preferredSchemeMode(scheme) !== null) return {};
    if (saved === null) return {};
    return saved === theme ? { clear: true } : { setTheme: saved, clear: true };
};
