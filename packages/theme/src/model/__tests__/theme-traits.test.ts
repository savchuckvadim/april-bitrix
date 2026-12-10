import { describe, expect, it } from 'vitest';
import { ColorSchemes, type ColorScheme } from '../color-schemes';
import {
    DEFAULT_THEME_TRAITS,
    THEME_TRAITS,
    THEME_TRAIT_DATASET_KEYS,
    applyThemeTraitDataset,
    getThemeTraits,
    themeTraitDataset,
    type DatasetTarget,
} from '../theme-traits';
import {
    COLOR_SCHEME_GROUPS,
    COLOR_SCHEME_LABEL,
    NEW_SCHEME_SUBGROUP,
} from '../scheme-catalog';
import { COLOR_SCHEME_SWATCH } from '../color-schemes';

/** 14 схем, которые жили до черт: их поведение меняться не должно. */
const CLASSIC: readonly ColorScheme[] = [
    'default',
    'blue',
    'violet',
    'pink',
    'green',
    'yellow',
    'orange',
    'red',
    'bx',
    'beige',
    'explosive-pink',
    'air',
    'claude',
    'aurora',
];

const target = (): DatasetTarget => ({ dataset: {} });

describe('черты темы: классические схемы не меняются', () => {
    it.each(CLASSIC)('%s — все черты выключены, тип звонка радио', scheme => {
        expect(getThemeTraits(scheme)).toEqual(DEFAULT_THEME_TRAITS);
        expect(DEFAULT_THEME_TRAITS).toEqual({
            flatCards: false,
            noAccentEdge: false,
            planTypeView: 'radio',
            quietHeader: false,
            listAlwaysTable: false,
            singleSubmit: false,
            fontBoost: false,
            hostSeamless: false,
        });
    });

    it.each(CLASSIC)('%s — ни одного data-атрибута черт на <html>', scheme => {
        expect(themeTraitDataset(getThemeTraits(scheme))).toEqual({});
    });
});

describe('черты темы: подгруппа «как часть Битрикса»', () => {
    it('«Битрикс» — всё включено, тип звонка кнопками', () => {
        expect(THEME_TRAITS.bitrix).toEqual({
            flatCards: true,
            noAccentEdge: true,
            planTypeView: 'buttons',
            quietHeader: true,
            listAlwaysTable: true,
            singleSubmit: true,
            fontBoost: true,
            hostSeamless: true,
        });
    });

    it('«Белая» — всё включено, тип звонка списком', () => {
        expect(THEME_TRAITS.white.planTypeView).toBe('select');
        expect(THEME_TRAITS.white.flatCards).toBe(true);
        expect(THEME_TRAITS.white.singleSubmit).toBe(true);
    });

    it('data-атрибуты «Битрикса» — kebab-ключи dataset и вид выбора типа', () => {
        expect(themeTraitDataset(THEME_TRAITS.bitrix)).toEqual({
            flat: '',
            noAccentEdge: '',
            quietHeader: '',
            listAlwaysTable: '',
            singleSubmit: '',
            fontBoost: '',
            hostSeamless: '',
            planTypeView: 'buttons',
        });
    });
});

describe('черты темы: подгруппа «с пасхалками»', () => {
    const EASTER = [
        'black',
        'sociopath',
        'coqueta',
        'mediterranean',
        'cristal',
    ] as const;

    it.each(EASTER)(
        '%s — спокойное поведение, но свой фон (hostSeamless выключен)',
        scheme => {
            expect(THEME_TRAITS[scheme]).toMatchObject({
                flatCards: true,
                noAccentEdge: true,
                quietHeader: true,
                listAlwaysTable: true,
                singleSubmit: true,
                fontBoost: true,
                hostSeamless: false,
            });
        },
    );

    it('выбор типа звонка разный — видны все три вида', () => {
        expect(EASTER.map(scheme => THEME_TRAITS[scheme].planTypeView)).toEqual(
            ['select', 'buttons', 'buttons', 'radio', 'select'],
        );
    });

    it('у «Средиземноморья» радио — атрибута вида выбора на <html> нет', () => {
        const dataset = themeTraitDataset(THEME_TRAITS.mediterranean);
        expect(dataset.planTypeView).toBeUndefined();
        expect(dataset.hostSeamless).toBeUndefined();
        expect(dataset.flat).toBe('');
    });
});

describe('applyThemeTraitDataset — смена схемы', () => {
    it('снимает атрибуты прежней схемы при переходе на классическую', () => {
        const el = target();
        applyThemeTraitDataset(el, THEME_TRAITS.bitrix);
        applyThemeTraitDataset(el, THEME_TRAITS.default);
        THEME_TRAIT_DATASET_KEYS.forEach(key => {
            expect(el.dataset[key]).toBeUndefined();
        });
    });

    it('не трогает чужие атрибуты (scale, glass)', () => {
        const el: DatasetTarget = {
            dataset: { scale: 'compact', glass: 'off' },
        };
        applyThemeTraitDataset(el, THEME_TRAITS.white);
        applyThemeTraitDataset(el, THEME_TRAITS.blue);
        expect(el.dataset).toEqual({ scale: 'compact', glass: 'off' });
    });

    it('«Белая» после «Битрикса» — вид выбора типа меняется на select', () => {
        const el = target();
        applyThemeTraitDataset(el, THEME_TRAITS.bitrix);
        applyThemeTraitDataset(el, THEME_TRAITS.white);
        expect(el.dataset.planTypeView).toBe('select');
    });
});

describe('каталог схем для палитры', () => {
    const grouped = COLOR_SCHEME_GROUPS.flatMap(group => group.schemes);

    it('каждая схема — ровно в одной группе', () => {
        expect([...grouped].sort()).toEqual([...ColorSchemes].sort());
        expect(new Set(grouped).size).toBe(grouped.length);
    });

    it('«Классические» — прежние 14 в прежнем порядке', () => {
        const classic = COLOR_SCHEME_GROUPS.find(g => g.id === 'classic');
        expect(classic?.label).toBe('Классические');
        expect(classic?.schemes).toEqual(CLASSIC);
    });

    it('«Новые» — две подгруппы: «как часть Битрикса» и «с пасхалками»', () => {
        const fresh = COLOR_SCHEME_GROUPS.find(g => g.id === 'new');
        expect(fresh?.label).toBe('Новые');
        expect(fresh?.subgroups?.map(sub => [sub.label, sub.schemes])).toEqual([
            ['Как часть Битрикса', ['bitrix', 'white']],
            [
                'С пасхалками',
                ['black', 'sociopath', 'coqueta', 'mediterranean', 'cristal'],
            ],
        ]);
        expect(fresh?.schemes).toEqual(
            fresh?.subgroups?.flatMap(sub => sub.schemes),
        );
        expect(NEW_SCHEME_SUBGROUP.cristal).toBe('easter');
        expect(NEW_SCHEME_SUBGROUP.white).toBe('host');
    });

    it('у каждой схемы hex-свотч', () => {
        ColorSchemes.forEach(scheme => {
            expect(COLOR_SCHEME_SWATCH[scheme]).toMatch(/^#[0-9a-fA-F]{6}$/);
        });
    });

    it('у каждой схемы русское название', () => {
        ColorSchemes.forEach(scheme => {
            expect(COLOR_SCHEME_LABEL[scheme]).toMatch(/[А-Яа-яЁё]/);
        });
    });
});
