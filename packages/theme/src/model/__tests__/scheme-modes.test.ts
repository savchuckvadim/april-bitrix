import { describe, expect, it } from 'vitest';
import { ColorSchemes } from '../color-schemes';
import {
    forcedSchemeMode,
    forcedSchemeModes,
    preferredSchemeMode,
    resolveSchemeMode,
} from '../scheme-modes';
import { isDarkTheme, themeWithMode, toggledTheme } from '../theme-mode';

describe('режимы схем', () => {
    it('«Чёрная» — только тёмная: светлый режим подменяется тёмным', () => {
        expect(forcedSchemeMode('black')).toBe('dark');
        expect(resolveSchemeMode('black', 'light')).toBe('dark');
        expect(preferredSchemeMode('black')).toBe('dark');
    });

    it('«Социопат» — обе, открывается тёмной, светлую не отбирает', () => {
        expect(forcedSchemeMode('sociopath')).toBeNull();
        expect(preferredSchemeMode('sociopath')).toBe('dark');
        expect(resolveSchemeMode('sociopath', 'light')).toBe('light');
    });

    it('остальные схемы режим не трогают', () => {
        ColorSchemes.filter(s => s !== 'black' && s !== 'sociopath').forEach(
            scheme => {
                expect(preferredSchemeMode(scheme)).toBeNull();
                expect(resolveSchemeMode(scheme, 'light')).toBe('light');
            },
        );
    });

    it('карта для инлайн-скрипта — только схемы с одним режимом', () => {
        expect(forcedSchemeModes(ColorSchemes)).toEqual({ black: 'dark' });
    });
});

describe('имя темы ↔ режим', () => {
    it('простые темы', () => {
        expect(isDarkTheme('dark')).toBe(true);
        expect(isDarkTheme('light')).toBe(false);
        expect(toggledTheme('light')).toBe('dark');
        expect(toggledTheme('dark')).toBe('light');
        expect(toggledTheme('system')).toBe('dark');
        expect(themeWithMode('system', 'dark')).toBe('dark');
    });

    it('составные темы — меняется только суффикс', () => {
        expect(toggledTheme('air-dark')).toBe('air-light');
        expect(toggledTheme('bx-light')).toBe('bx-dark');
        expect(themeWithMode('default-light', 'dark')).toBe('default-dark');
        expect(themeWithMode('default-dark', 'dark')).toBe('default-dark');
    });
});
