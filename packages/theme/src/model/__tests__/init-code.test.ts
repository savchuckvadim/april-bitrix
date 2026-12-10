import { describe, expect, it } from 'vitest';
import { buildThemeInitCode } from '../init-code';
import { nextUIScale, resolveEffectiveScale } from '../effective-scale';

/**
 * Инлайн-скрипт до гидратации: прогоняем его код на подменённых document /
 * localStorage / window и смотрим, что он оставил на <html>.
 */
interface FakeRoot {
    classes: string[];
    dataset: Record<string, string>;
    style: { colorScheme?: string };
}

const run = (
    storage: Record<string, string>,
    defaultTheme = 'light',
    glass?: 'off',
): FakeRoot => {
    const root: FakeRoot = { classes: [], dataset: {}, style: {} };
    const document = {
        documentElement: {
            dataset: root.dataset,
            style: root.style,
            classList: { add: (cls: string) => root.classes.push(cls) },
        },
    };
    const localStorage = {
        getItem: (key: string): string | null => storage[key] ?? null,
    };
    const window = { matchMedia: () => ({ matches: false }) };
    const code = buildThemeInitCode(defaultTheme, glass);
    new Function('document', 'localStorage', 'window', code)(
        document,
        localStorage,
        window,
    );
    return root;
};

describe('скрипт инициализации темы', () => {
    it('классическая схема — как раньше: класс, масштаб, без черт', () => {
        const root = run({ 'color-scheme': 'blue', 'ui-scale': 'large' });
        expect(root.classes).toEqual(['light', 'blue-light']);
        expect(root.dataset).toEqual({ scale: 'large' });
    });

    it('без сохранённого — default и compact', () => {
        const root = run({});
        expect(root.classes).toEqual(['light', 'default-light']);
        expect(root.dataset).toEqual({ scale: 'compact' });
    });

    it('«Битрикс» — черты на <html> до гидратации и масштаб на ступень крупнее', () => {
        const root = run({ 'color-scheme': 'bitrix', 'ui-scale': 'dense' });
        expect(root.classes).toContain('bitrix-light');
        expect(root.dataset).toMatchObject({
            flat: '',
            noAccentEdge: '',
            quietHeader: '',
            hostSeamless: '',
            planTypeView: 'buttons',
            scale: 'compact',
        });
    });

    it('явный выбор масштаба fontBoost не перетирает', () => {
        const root = run({
            'color-scheme': 'white',
            'ui-scale': 'comfortable',
            'ui-scale-explicit': '1',
        });
        expect(root.dataset.scale).toBe('comfortable');
        expect(root.dataset.planTypeView).toBe('select');
    });

    it('тёмный режим «Битрикса» — класс bitrix-dark', () => {
        const root = run({ theme: 'dark', 'color-scheme': 'bitrix' });
        expect(root.classes).toEqual(['dark', 'bitrix-dark']);
        expect(root.style.colorScheme).toBe('dark');
    });

    it('«Чёрная» в светлом режиме — тёмная до гидратации, вместе с .dark', () => {
        const root = run({ theme: 'light', 'color-scheme': 'black' });
        expect(root.classes).toEqual(['dark', 'black-dark']);
        expect(root.style.colorScheme).toBe('dark');
        expect(root.dataset.planTypeView).toBe('select');
        expect(root.dataset.hostSeamless).toBeUndefined();
    });

    it('«Чёрная» из составной темы — суффикс темы тоже тёмный', () => {
        const root = run({}, 'black-light');
        expect(root.classes).toEqual(['black-dark', 'black-dark']);
    });

    it('«Социопат» в светлом режиме остаётся светлым', () => {
        const root = run({ theme: 'light', 'color-scheme': 'sociopath' });
        expect(root.classes).toEqual(['light', 'sociopath-light']);
        expect(root.dataset.planTypeView).toBe('buttons');
    });

    it('после «Чёрной» на другой схеме — первый кадр запомненной темой', () => {
        const root = run({
            theme: 'dark',
            'color-scheme': 'blue',
            'theme-before-scheme': 'light',
        });
        expect(root.classes).toEqual(['light', 'blue-light']);
    });

    it('на «Социопате» запомненную тему не возвращаем', () => {
        const root = run({
            theme: 'dark',
            'color-scheme': 'sociopath',
            'theme-before-scheme': 'light',
        });
        expect(root.classes).toEqual(['dark', 'sociopath-dark']);
    });

    it('стекло выключено жёстко — data-glass="off"', () => {
        const root = run({ 'ui-glass': 'on' }, 'light', 'off');
        expect(root.dataset.glass).toBe('off');
    });
});

describe('итоговый масштаб', () => {
    it('ступень вверх и потолок на xl', () => {
        expect(nextUIScale('dense')).toBe('compact');
        expect(nextUIScale('large')).toBe('xl');
        expect(nextUIScale('xl')).toBe('xl');
    });

    it('fontBoost поднимает только невыбранный руками масштаб', () => {
        expect(
            resolveEffectiveScale({
                scale: 'compact',
                explicit: false,
                fontBoost: true,
            }),
        ).toBe('comfortable');
        expect(
            resolveEffectiveScale({
                scale: 'compact',
                explicit: true,
                fontBoost: true,
            }),
        ).toBe('compact');
        expect(
            resolveEffectiveScale({
                scale: 'compact',
                explicit: false,
                fontBoost: false,
            }),
        ).toBe('compact');
    });
});
