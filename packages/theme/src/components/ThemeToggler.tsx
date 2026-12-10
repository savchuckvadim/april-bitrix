'use client';

import { useEffect, useState } from 'react';
import { useTheme } from 'next-themes';
import { MoonStar, SunDim } from 'lucide-react';

import { ColorSchemePicker } from './ColorSchemePicker';
import { useColorScheme } from '../hook/useColorScheme';
import { COLOR_SCHEME_LABEL } from '../model/scheme-catalog';
import { isDarkTheme, toggledTheme } from '../model/theme-mode';
import { THEME_BEFORE_SCHEME_STORAGE_KEY } from '../model/theme-memory';

/*
 * Имя темы и переворот режима — model/theme-mode.ts (простые `light`/`dark`
 * и составные `<схема>-<режим>` темы приложений).
 */
export const ThemeToggler = ({
    pickerAlign = 'end',
}: {
    /**
     * Прокидывается в ColorSchemePicker — см. его докблок. По умолчанию 'end':
     * переключатель почти всегда стоит в правом конце шапки, и палитра должна
     * расти влево. Если места не хватит, сторона скорректируется сама.
     */
    pickerAlign?: 'start' | 'end';
}) => {
    const { theme, setTheme } = useTheme();
    const { scheme, modeLocked } = useColorScheme();

    /*
     * На сервере темы не существует, поэтому до гидратации иконку выбирать
     * нельзя: сервер отдал бы «солнце», клиент тут же нарисовал «луну», и React
     * ронял бы всё дерево с Hydration failed. Раньше это не всплывало только
     * потому, что переключатель показывали внутри уже раскрытой панели, то есть
     * после гидратации.
     */
    const [isMounted, setIsMounted] = useState(false);
    useEffect(() => setIsMounted(true), []);

    const isDark = isMounted && isDarkTheme(theme);
    /*
     * У схемы с одним режимом («Чёрная») кнопка остаётся на месте — шапка не
     * прыгает при смене схемы, — но неактивна и объясняет почему.
     */
    const locked = isMounted && modeLocked;
    const label = locked
        ? `У схемы «${COLOR_SCHEME_LABEL[scheme]}» только ${isDark ? 'тёмный' : 'светлый'} режим`
        : isDark
          ? 'Светлая тема'
          : 'Тёмная тема';

    return (
        // gap-2, а не gap-1: у кнопки-свотча нет внутреннего отступа (это
        // голый квадрат 20×20), и при четырёх пикселях она зрительно слипалась
        // с иконкой темы.
        <div className="text-foreground flex items-center gap-2">
            <button
                type="button"
                onClick={() => {
                    // Режим выбран руками — запомненную до «Социопата» тему
                    // больше не возвращаем (model/theme-memory.ts).
                    localStorage.removeItem(THEME_BEFORE_SCHEME_STORAGE_KEY);
                    setTheme(toggledTheme(theme));
                }}
                disabled={locked}
                aria-label={label}
                title={label}
                suppressHydrationWarning
                className={
                    locked
                        ? 'cursor-default opacity-40'
                        : 'cursor-pointer transition-transform duration-300'
                }
            >
                {isDark ? <MoonStar size={20} /> : <SunDim size={20} />}
            </button>

            <ColorSchemePicker align={pickerAlign} />
        </div>
    );
};
