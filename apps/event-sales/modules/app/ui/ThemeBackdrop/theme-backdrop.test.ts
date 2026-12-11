import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ColorScheme } from '@workspace/theme';
import { STATIC_ASSET_VERSION } from '@/modules/app/lib/utills/static-asset';
import { THEME_BACKDROP_ART, getBackdropArt } from './theme-backdrop-art';
import { ThemeBackdrop } from './ThemeBackdrop';

const scheme = vi.hoisted(() => ({ current: 'default' as string }));

vi.mock('@workspace/theme', () => ({
    useColorScheme: () => ({ scheme: scheme.current }),
}));

const PUBLIC_DIR = resolve(__dirname, '../../../../public');
const css = readFileSync(resolve(__dirname, 'theme-backdrop.css'), 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '');

const render = (value: ColorScheme, compact = false): string => {
    scheme.current = value;
    return renderToStaticMarkup(createElement(ThemeBackdrop, { compact }));
};

describe('фон-призрак: какие схемы', () => {
    it('только четыре схемы «с пасхалками»; у «Кокетки» фона нет', () => {
        expect(Object.keys(THEME_BACKDROP_ART).sort()).toEqual(
            ['black', 'cristal', 'mediterranean', 'sociopath'].sort(),
        );
        expect(getBackdropArt('coqueta')).toBeNull();
        expect(getBackdropArt('bitrix')).toBeNull();
    });

    it.each(Object.values(THEME_BACKDROP_ART))(
        '$id — файл есть в public/, пропорция совпадает с viewBox',
        art => {
            const file = resolve(PUBLIC_DIR, `.${art.src}`);
            expect(existsSync(file)).toBe(true);
            const svg = readFileSync(file, 'utf8');
            const box = svg.match(/viewBox="([^"]+)"/)?.[1]?.split(/\s+/);
            expect(box).toBeDefined();
            expect(art.ratio).toBeCloseTo(Number(box?.[2]) / Number(box?.[3]), 3);
        },
    );

    it('классическая схема и «Кокетка» — ничего не рендерится', () => {
        expect(render('default')).toBe('');
        expect(render('coqueta')).toBe('');
    });
});

describe('фон-призрак: разметка', () => {
    beforeEach(() => {
        scheme.current = 'default';
    });

    it('«Чёрная» — леттеринг маской, зерно и капля; не для чтения', () => {
        const html = render('black');
        expect(html).toContain('aria-hidden="true"');
        expect(html).toContain('data-art="black-lettering"');
        expect(html).toContain(
            `-webkit-mask-image:url(&quot;/theme-art/black-lettering.svg?v=${STATIC_ASSET_VERSION}&quot;)`,
        );
        expect(html).toContain('data-wash="grain"');
        expect(html).toContain('es-theme-backdrop__drop');
    });

    it('«Социопат» — подпись в углу, во вкладке карточки её нет', () => {
        expect(render('sociopath')).toContain('sociopath.');
        const compact = render('sociopath', true);
        expect(compact).toContain('data-compact=""');
        expect(compact).not.toContain('sociopath.<');
    });

    it('вкладка задачи — метка у верха, без подписи в углу', () => {
        scheme.current = 'sociopath';
        const html = renderToStaticMarkup(
            createElement(ThemeBackdrop, { compact: false, selfSized: true }),
        );
        expect(html).toContain('data-self-sized=""');
        expect(html).not.toContain('sociopath.<');
    });

    it('во вкладке карточки нет сплошных слоёв', () => {
        expect(render('cristal')).toContain('data-wash="photo"');
        expect(render('cristal', true)).not.toContain('data-wash');
    });
});

describe('theme-backdrop.css — разные экраны и старый Chrome', () => {
    it('слой позади контента и не ловит мышь', () => {
        expect(css).toMatch(/position: fixed;/);
        expect(css).toMatch(/z-index: -1;/);
        expect(css).toMatch(/pointer-events: none;/);
    });

    it('картинка вписана по ширине и по высоте', () => {
        expect(css).toMatch(/-webkit-mask-size: contain;/);
        expect(css).toMatch(/width: min\(var\(--art-max-w\), 86vw, calc\(var\(--art-max-h\) \* var\(--art-ratio\)\)\)/);
    });

    it('каждое свойство маски продублировано с -webkit- (Chrome 99–109)', () => {
        const bare = [...css.matchAll(/(?<![-\w])mask-([a-z]+):/g)].map(m => m[1]);
        bare.forEach(prop => {
            expect(css).toContain(`-webkit-mask-${prop}:`);
        });
    });

    it('без анимаций, blur, color-mix, :has и @container', () => {
        expect(css).not.toMatch(/animation|@keyframes|blur\(|color-mix\(|:has\(|@container/);
    });

    it('во вкладке задачи — у верха, сдвиг только по горизонтали', () => {
        expect(css).toMatch(
            /\[data-self-sized\] \.es-theme-backdrop__figure \{[^}]*top: 140px;[^}]*transform: translateX\(-50%\);/,
        );
    });

    it('у каждой картинки есть размер во вкладке карточки', () => {
        Object.values(THEME_BACKDROP_ART).forEach(art => {
            expect(css).toContain(`[data-compact][data-art='${art.id}']`);
        });
    });
});
