'use client';

import React, { createContext, useCallback, useEffect, useState } from 'react';
import { useTheme } from 'next-themes';

/*
 * Сами константы живут в ../model/color-schemes — их читает и серверный
 * ThemeInitScript, которому нельзя тянуть этот 'use client'-модуль.
 * Реэкспорт сохраняет прежнюю точку импорта.
 */
import { ColorSchemes, UIScales } from '../model/color-schemes';
import type { ColorScheme, UIScale } from '../model/color-schemes';
import {
    DEFAULT_UI_SCALE,
    UI_SCALE_EXPLICIT_STORAGE_KEY,
    UI_SCALE_STORAGE_KEY,
    resolveEffectiveScale,
} from '../model/effective-scale';
import { forcedSchemeMode, resolveSchemeMode } from '../model/scheme-modes';
import {
    THEME_BEFORE_SCHEME_STORAGE_KEY,
    planSchemeTheme,
    type SchemeThemeReason,
} from '../model/theme-memory';
import {
    applyThemeTraitDataset,
    getThemeTraits,
    type ThemeTraits,
} from '../model/theme-traits';

export { ColorSchemes, UIScales };
export type { ColorScheme, UIScale };

interface ColorContextValue {
    scheme: ColorScheme;
    /**
     * Выбор схемы. Схема со своим режимом переводит тему в него: «Чёрная» —
     * только тёмная, «Социопат» открывается тёмной (model/scheme-modes.ts).
     */
    setScheme: (s: ColorScheme) => void;
    /** У схемы один режим — переключатель солнце/луна ей не нужен. */
    modeLocked: boolean;
    /**
     * Итоговый масштаб — тот, что стоит на <html> (с учётом fontBoost схемы).
     */
    scale: UIScale;
    /**
     * Программная установка масштаба (подсказка встройки и т. п.): явным
     * выбором пользователя НЕ считается, fontBoost схемы поверх неё действует.
     */
    setScale: (s: UIScale) => void;
    /** Выбор пользователя (кнопки −/%/+): дальше fontBoost его не трогает. */
    chooseScale: (s: UIScale) => void;
    /** Черты текущей схемы — см. model/theme-traits.ts. */
    traits: ThemeTraits;
}

export const ColorContext = createContext<ColorContextValue | null>(null);

/**
 * Приложения задают тему двумя способами, и провайдер обязан понимать оба.
 *
 *  · Простой: `light` / `dark` — схема берётся из состояния провайдера.
 *  · Составной: `<схема>-<light|dark>` (`air-dark`, `default-dark`) — схема уже
 *    внутри имени темы.
 *
 * Раньше составной случай разбирался неверно: класс собирался как
 * `${scheme}-${theme}` и давал мусор вроде `default-air-dark`, под который нет
 * ни одного правила CSS. Работал при этом класс от next-themes, а мусорный
 * копился на <html> при каждом переключении, потому что в список на удаление
 * он не попадал. Заодно выбор цветовой схемы в таких приложениях ни на что не
 * влиял.
 */
const splitTheme = (
    theme: string | undefined,
): { scheme: ColorScheme | null; mode: 'light' | 'dark' } => {
    if (!theme) return { scheme: null, mode: 'light' };

    const dashIndex = theme.lastIndexOf('-');
    if (dashIndex > 0) {
        const prefix = theme.slice(0, dashIndex) as ColorScheme;
        const suffix = theme.slice(dashIndex + 1);
        if (
            (suffix === 'light' || suffix === 'dark') &&
            ColorSchemes.includes(prefix)
        ) {
            return { scheme: prefix, mode: suffix };
        }
    }

    return { scheme: null, mode: theme === 'dark' ? 'dark' : 'light' };
};

export const AprilThemeProvider = ({
    children,
}: {
    children: React.ReactNode;
}) => {
    // Дефолт compact: приложения живут во фреймах насыщенного UI Bitrix24,
    // мелкий масштаб роднее; пользовательский выбор персистится в localStorage.
    const [scheme, setScheme] = useState<ColorScheme>('default');
    const [scale, setScale] = useState<UIScale>(DEFAULT_UI_SCALE);
    const [scaleExplicit, setScaleExplicit] = useState(false);
    /*
     * Сохранённый выбор прочитан. До этого <html> не трогаем: его уже
     * правильно расставил ThemeInitScript, а состояние провайдера ещё
     * дефолтное — запись в DOM на первом проходе на кадр перекрашивала бы
     * страницу в default и снимала черты схемы.
     */
    const [ready, setReady] = useState(false);
    const { theme, setTheme } = useTheme();
    const traits = getThemeTraits(scheme);
    const effectiveScale = resolveEffectiveScale({
        scale,
        explicit: scaleExplicit,
        fontBoost: traits.fontBoost,
    });

    const chooseScale = useCallback((next: UIScale) => {
        setScale(next);
        setScaleExplicit(true);
        localStorage.setItem(UI_SCALE_EXPLICIT_STORAGE_KEY, '1');
    }, []);

    const fromTheme = splitTheme(theme);
    // Режим в классе <схема>-<режим>: у схемы с одним режимом — её режим.
    const mode = resolveSchemeMode(scheme, fromTheme.mode);
    const modeLocked = forcedSchemeMode(scheme) !== null;

    /*
     * Тема next-themes под схему (model/theme-memory.ts): схема со своим
     * режимом переводит в него и саму тему — тогда .dark (Tailwind dark:) и
     * иконка переключателя совпадают с тем, что видно; прежняя тема
     * пользователя запоминается и возвращается на схеме без своего режима.
     */
    const applySchemeTheme = useCallback(
        (target: ColorScheme, reason: SchemeThemeReason) => {
            const plan = planSchemeTheme({
                scheme: target,
                theme,
                saved: localStorage.getItem(THEME_BEFORE_SCHEME_STORAGE_KEY),
                reason,
            });
            if (plan.save !== undefined) {
                localStorage.setItem(THEME_BEFORE_SCHEME_STORAGE_KEY, plan.save);
            }
            if (plan.clear) {
                localStorage.removeItem(THEME_BEFORE_SCHEME_STORAGE_KEY);
            }
            if (plan.setTheme !== undefined) setTheme(plan.setTheme);
        },
        [setTheme, theme],
    );

    /* Выбор схемы пользователем в палитре. */
    const selectScheme = useCallback(
        (next: ColorScheme) => {
            setScheme(next);
            applySchemeTheme(next, 'select');
        },
        [applySchemeTheme],
    );

    useEffect(() => {
        const stored = localStorage.getItem('color-scheme') as ColorScheme;
        if (stored && ColorSchemes.includes(stored)) setScheme(stored);
        const storedScale = localStorage.getItem(
            UI_SCALE_STORAGE_KEY,
        ) as UIScale;
        if (storedScale && UIScales.includes(storedScale)) {
            setScale(storedScale);
        }
        setScaleExplicit(
            localStorage.getItem(UI_SCALE_EXPLICIT_STORAGE_KEY) === '1',
        );
        setReady(true);
    }, []);

    /*
     * Схему из составной темы подхватываем один раз, и только если пользователь
     * ещё не выбирал её сам: иначе `defaultTheme="air-dark"` перетирал бы выбор
     * при каждой перерисовке.
     */
    useEffect(() => {
        if (!fromTheme.scheme) return;
        if (localStorage.getItem('color-scheme')) return;
        setScheme(fromTheme.scheme);
    }, [fromTheme.scheme]);

    useEffect(() => {
        if (!ready) return;
        const className = `${scheme}-${mode}`;
        document.documentElement.classList.remove(
            ...ColorSchemes.flatMap(s => [`${s}-light`, `${s}-dark`]),
        );
        document.documentElement.classList.add(className);
        localStorage.setItem('color-scheme', scheme);
    }, [ready, scheme, mode]);

    /*
     * Схема уже стоит, а тема с ней разошлась: «Чёрная» при светлой теме
     * (сохранена так, переключена в соседнем приложении того же домена) —
     * возвращаем теме тёмный режим, как SkinModeScript в gran-kush; схема без
     * своего режима при запомненной теме — возвращаем её (инлайн-скрипт уже
     * нарисовал первый кадр ею). Класс схемы верен и без этого (mode выше).
     */
    useEffect(() => {
        if (!ready || theme === undefined) return;
        applySchemeTheme(scheme, 'sync');
    }, [ready, theme, scheme, applySchemeTheme]);

    // Черты схемы — data-атрибутами на <html> (их же ставит ThemeInitScript
    // до гидратации): CSS гасит рамки и кромки, не дожидаясь React.
    useEffect(() => {
        if (!ready) return;
        applyThemeTraitDataset(document.documentElement, traits);
    }, [ready, traits]);

    // На <html> — итог, в хранилище — выбор: вернулся на классическую
    // схему — получил ровно свой масштаб.
    useEffect(() => {
        if (!ready) return;
        document.documentElement.dataset.scale = effectiveScale;
    }, [ready, effectiveScale]);

    useEffect(() => {
        if (!ready) return;
        localStorage.setItem(UI_SCALE_STORAGE_KEY, scale);
    }, [ready, scale]);

    return (
        <ColorContext.Provider
            value={{
                scheme,
                setScheme: selectScheme,
                modeLocked,
                scale: effectiveScale,
                setScale,
                chooseScale,
                traits,
            }}
        >
            {children}
        </ColorContext.Provider>
    );
};
