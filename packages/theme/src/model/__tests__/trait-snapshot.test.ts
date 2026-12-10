import { describe, expect, it } from 'vitest';
import { ColorSchemes } from '../color-schemes';
import {
    DEFAULT_THEME_TRAITS,
    THEME_TRAITS,
    themeTraitDataset,
} from '../theme-traits';
import {
    THEME_TRAIT_ATTRIBUTES,
    createTraitSnapshot,
    readThemeTraitDataset,
} from '../trait-snapshot';

describe('черты с <html> — обратное чтение dataset', () => {
    it.each([...ColorSchemes])('%s — запись и чтение сходятся', scheme => {
        const traits = THEME_TRAITS[scheme];
        expect(readThemeTraitDataset(themeTraitDataset(traits))).toEqual(
            traits,
        );
    });

    it('пустой <html> и мусор в виде выбора — поведение классических схем', () => {
        expect(readThemeTraitDataset({})).toEqual(DEFAULT_THEME_TRAITS);
        expect(
            readThemeTraitDataset({ planTypeView: 'tiles' }).planTypeView,
        ).toBe('radio');
    });

    it('чужие атрибуты (scale, glass) на черты не влияют', () => {
        expect(
            readThemeTraitDataset({ scale: 'large', glass: 'off' }),
        ).toEqual(DEFAULT_THEME_TRAITS);
    });

    it('фильтр наблюдателя — kebab-имена атрибутов черт', () => {
        expect(THEME_TRAIT_ATTRIBUTES).toContain('data-flat');
        expect(THEME_TRAIT_ATTRIBUTES).toContain('data-no-accent-edge');
        expect(THEME_TRAIT_ATTRIBUTES).toContain('data-plan-type-view');
    });
});

describe('снимок для useSyncExternalStore', () => {
    it('тот же объект, пока черты не поменялись', () => {
        let dataset: Record<string, string> = themeTraitDataset(
            THEME_TRAITS.black,
        );
        const snapshot = createTraitSnapshot(() => dataset);
        const first = snapshot();
        expect(first).toEqual(THEME_TRAITS.black);
        dataset = { ...dataset, scale: 'xl' };
        expect(snapshot()).toBe(first);

        dataset = themeTraitDataset(THEME_TRAITS.sociopath);
        const second = snapshot();
        expect(second).not.toBe(first);
        expect(second.planTypeView).toBe('buttons');
    });

    it('классическая схема — сам DEFAULT_THEME_TRAITS', () => {
        const snapshot = createTraitSnapshot(() => ({}));
        expect(snapshot()).toBe(DEFAULT_THEME_TRAITS);
    });
});
