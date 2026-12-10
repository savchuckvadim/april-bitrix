import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Контраст WCAG AA (≥ 4,5:1) в схемах «с пасхалками»: считаем прямо по
 * hex-токенам CSS. Пары — то, что реально стоит текстом на заливке: текст
 * на фоне и карточке, текст кнопок (primary, «Отправить», destructive),
 * цветной текст статусов и ссылок на карточке и фоне.
 */
const THEMES_DIR = resolve(__dirname, '../../../../ui/src/styles/themes');

const FILES = [
    'black-dark.css',
    'sociopath-light.css',
    'sociopath-dark.css',
    'coqueta-light.css',
    'coqueta-dark.css',
    'mediterranean-light.css',
    'mediterranean-dark.css',
    'cristal-light.css',
    'cristal-dark.css',
];

const PAIRS: readonly (readonly [string, string])[] = [
    ['foreground', 'background'],
    ['card-foreground', 'card'],
    ['popover-foreground', 'popover'],
    ['primary-foreground', 'primary'],
    ['action-foreground', 'action'],
    ['destructive-foreground', 'destructive'],
    ['muted-foreground', 'card'],
    ['destructive', 'card'],
    ['success', 'card'],
    ['warning', 'card'],
    ['primary', 'card'],
    ['primary', 'background'],
];

const tokens = (file: string): Record<string, string> => {
    const css = readFileSync(resolve(THEMES_DIR, file), 'utf8');
    const result: Record<string, string> = {};
    for (const match of css.matchAll(/--([a-z0-9-]+):\s*(#[0-9a-fA-F]{6})\s*;/g)) {
        const [, name, value] = match;
        if (name && value) result[name] = value;
    }
    return result;
};

const channel = (hex: string, offset: number): number => {
    const value = parseInt(hex.slice(1 + offset, 3 + offset), 16) / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
};

const luminance = (hex: string): number =>
    0.2126 * channel(hex, 0) + 0.7152 * channel(hex, 2) + 0.0722 * channel(hex, 4);

const contrast = (a: string, b: string): number => {
    const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
    return ((hi ?? 0) + 0.05) / ((lo ?? 0) + 0.05);
};

describe('контраст — расчёт', () => {
    it('чёрный на белом 21:1, белый на #f44848 ≈ 3,58', () => {
        expect(contrast('#000000', '#ffffff')).toBeCloseTo(21, 1);
        expect(contrast('#ffffff', '#f44848')).toBeCloseTo(3.58, 1);
    });
});

describe.each(FILES)('контраст WCAG AA — %s', file => {
    const values = tokens(file);

    it.each(PAIRS.map(([text, fill]) => [text, fill] as const))(
        '%s на %s ≥ 4,5',
        (text, fill) => {
            const a = values[text];
            const b = values[fill];
            expect(a, `нет токена --${text}`).toBeDefined();
            expect(b, `нет токена --${fill}`).toBeDefined();
            expect(contrast(a ?? '', b ?? '')).toBeGreaterThanOrEqual(4.5);
        },
    );
});
