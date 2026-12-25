import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { THEME_TRAIT_DATASET_KEY } from '../theme-traits';

/**
 * CSS группы «Новые» и черт темы: правила совместимости со старыми Windows
 * (Chrome 99–109) и ловушки каскада, на которых уже обжигались.
 */
const THEMES_DIR = resolve(__dirname, '../../../../ui/src/styles/themes');
const read = (file: string): string =>
    readFileSync(resolve(THEMES_DIR, file), 'utf8');

const SCHEME_FILES = [
    'bitrix-light.css',
    'bitrix-dark.css',
    'white-light.css',
    'white-dark.css',
    'black-dark.css',
    'sociopath-light.css',
    'sociopath-dark.css',
    'coqueta-light.css',
    'coqueta-dark.css',
    'mediterranean-light.css',
    'mediterranean-dark.css',
    'cristal-light.css',
    'cristal-dark.css',
    'host-group-events.css',
];
const NEW_FILES = [...SCHEME_FILES, 'theme-traits.css', 'easter-group.css'];

/** Без комментариев — в них слова вроде «color-mix» законны. */
const code = (file: string): string =>
    read(file).replace(/\/\*[\s\S]*?\*\//g, '');

/** kebab-case data-атрибута из ключа dataset. */
const toAttr = (key: string): string =>
    `data-${key.replace(/[A-Z]/g, ch => `-${ch.toLowerCase()}`)}`;

describe('CSS новых схем — совместимость с Chrome 99–109', () => {
    it.each(NEW_FILES)('%s — без color-mix, :has и @container', file => {
        const css = code(file);
        expect(css).not.toMatch(/color-mix\(/);
        expect(css).not.toMatch(/:has\(/);
        expect(css).not.toMatch(/@container/);
    });

    it.each(SCHEME_FILES)('%s — цвета только hex/rgb', file => {
        expect(code(file)).not.toMatch(/oklch\(|hsl\(|lab\(/);
    });

    it.each(SCHEME_FILES)(
        '%s — не задаёт стекло (иначе data-glass="off" проигрывает)',
        file => {
            expect(code(file)).not.toMatch(/--fx-glass/);
        },
    );
});

describe('подключение в themes.css', () => {
    const themes = read('themes.css');

    it('все новые файлы подключены, и после april-tokens.css', () => {
        const tokens = themes.indexOf("@import './april-tokens.css'");
        expect(tokens).toBeGreaterThanOrEqual(0);
        NEW_FILES.forEach(file => {
            expect(themes.indexOf(`@import './${file}'`)).toBeGreaterThan(
                tokens,
            );
        });
    });
});

describe('theme-traits.css — селекторы совпадают с dataset черт', () => {
    const css = code('theme-traits.css');

    it.each(['flatCards', 'noAccentEdge', 'hostSeamless'] as const)(
        'черта %s оформлена правилом по своему атрибуту',
        trait => {
            expect(css).toContain(
                `:root[${toAttr(THEME_TRAIT_DATASET_KEY[trait])}]`,
            );
        },
    );

    it('hostFrameOnRequest: каркас, который просит рамку, слияние не снимает', () => {
        const seamless = `:root[${toAttr(THEME_TRAIT_DATASET_KEY.hostSeamless)}]`;
        const onRequest = toAttr(THEME_TRAIT_DATASET_KEY.hostFrameOnRequest);
        (['outer', 'inner'] as const).forEach(part => {
            expect(css).toContain(
                `${seamless}:not([${onRequest}]) [data-host-frame='${part}']`,
            );
            expect(css).toContain(
                `${seamless} [data-host-frame='${part}']:not([data-host-frame-keep])`,
            );
        });
        // правила слияния без оговорок не осталось: иначе «Белая» снимет рамку и у конструктора
        expect(css).not.toMatch(/\[data-host-seamless\] \[data-host-frame='(outer|inner)'\]\s*[{,]/);
    });
});

describe('подгруппа «с пасхалками» — решения владельца', () => {
    it('«Чёрная» — только тёмная: файла и правил black-light нет', () => {
        expect(read('themes.css')).not.toContain('black-light');
        expect(code('black-dark.css')).not.toContain('black-light');
    });

    it.each(['coqueta-light.css', 'coqueta-dark.css'])(
        '%s — только цвета: без шрифтов, градиентов и картинок',
        file => {
            const css = code(file);
            expect(css).not.toMatch(/font-family|--font|gradient|url\(/);
            expect(css).not.toMatch(/inset/);
        },
    );

    it('картинок и пасхалок в общих стилях нет — они только в «Звонках»', () => {
        ['easter-group.css', ...SCHEME_FILES].forEach(file => {
            expect(code(file)).not.toMatch(/url\(|::before|::after|animation/);
        });
    });

    it.each([
        'black-dark.css',
        'sociopath-light.css',
        'sociopath-dark.css',
        'coqueta-light.css',
        'coqueta-dark.css',
        'mediterranean-light.css',
        'mediterranean-dark.css',
        'cristal-light.css',
        'cristal-dark.css',
    ])('%s — задаёт тень карточки без рамки и кнопку действия', file => {
        const css = code(file);
        expect(css).toContain('--flat-card-shadow');
        expect(css).toContain('--action:');
    });
});

describe('flatCards — зазор между карточками с ореолом', () => {
    it('шире только по data-flat, классические схемы не задеты', () => {
        const css = code('theme-traits.css');
        expect(css).toMatch(/:root\[data-flat\] \[data-card-stack\] \{\s*gap: 1rem;/);
        expect(css).not.toMatch(/(^|\n)\[data-card-stack\]/);
    });
});
