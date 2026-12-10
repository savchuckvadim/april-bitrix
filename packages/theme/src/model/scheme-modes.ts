/*
 * Режимы схем: у каких схем светлого режима нет и с какого режима схема
 * начинается, когда её выбирают.
 *
 * Классические схемы и большинство «Новых» живут в обоих режимах — их здесь
 * нет. Исключения (как в gran-kush, apps/crm/.../config/skins.ts):
 *  · black — только тёмная: светлой «Чёрной» не существует;
 *  · sociopath — обе, но выбранная в палитре открывается тёмной.
 *
 * Как это доходит до <html> (почему одного CSS мало): класс схемы собирается
 * как `<схема>-<режим>`, а режим — это тема next-themes (`light`/`dark`).
 * Будь у «Чёрной» режим светлым, на <html> встал бы `black-light`: под него
 * нет ни токенов, ни :root[class*='-dark'] из april-tokens.css, ни
 * Tailwind-варианта dark: (он смотрит на класс `.dark`). Поэтому режим схемы
 * с одним режимом подменяется везде, где собирается класс: в инлайн-скрипте
 * до гидратации (init-code.ts) и в провайдере; провайдер вдобавок переводит
 * саму тему next-themes в тёмную, чтобы `.dark` и иконка переключателя
 * совпадали с тем, что видно. Переключатель солнце/луна у такой схемы
 * неактивен (ThemeToggler).
 *
 * Модуль серверный (без 'use client'): его читает инлайн-скрипт.
 */
import type { ColorScheme } from './color-schemes';

export type ThemeMode = 'light' | 'dark';

export interface SchemeModePolicy {
    /** Единственный режим схемы; нет — схема живёт в обоих. */
    only?: ThemeMode;
    /** С какого режима схема открывается при выборе в палитре. */
    initial?: ThemeMode;
}

export const SCHEME_MODE_POLICY: Partial<Record<ColorScheme, SchemeModePolicy>> =
    {
        black: { only: 'dark' },
        sociopath: { initial: 'dark' },
    };

/** Режим, в который схема загоняет всегда; null — режим выбирает пользователь. */
export const forcedSchemeMode = (scheme: ColorScheme): ThemeMode | null =>
    SCHEME_MODE_POLICY[scheme]?.only ?? null;

/** Режим, на который переключаемся при выборе схемы; null — оставляем текущий. */
export const preferredSchemeMode = (scheme: ColorScheme): ThemeMode | null => {
    const policy = SCHEME_MODE_POLICY[scheme];
    return policy?.only ?? policy?.initial ?? null;
};

/** Режим, который реально встанет в класс `<схема>-<режим>`. */
export const resolveSchemeMode = (
    scheme: ColorScheme,
    mode: ThemeMode,
): ThemeMode => forcedSchemeMode(scheme) ?? mode;

/** Схема → её единственный режим: для инлайн-скрипта (JSON). */
export const forcedSchemeModes = (
    schemes: readonly ColorScheme[],
): Record<string, ThemeMode> => {
    const result: Record<string, ThemeMode> = {};
    schemes.forEach(scheme => {
        const forced = forcedSchemeMode(scheme);
        if (forced) result[scheme] = forced;
    });
    return result;
};
