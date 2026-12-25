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
    COLOR_SCHEME_LABEL,
    COLOR_SCHEME_ORDER,
} from '../scheme-catalog';
import { PICKER_PANEL_WIDTH_PX } from '../picker-side';
import { SCHEME_GRID_COLUMNS } from '../../components/SchemeSwatchGrid';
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
            checklistChoiceView: 'chips',
            quietHeader: false,
            listAlwaysTable: false,
            singleSubmit: false,
            fontBoost: false,
            hostSeamless: false,
            hostFrameOnRequest: false,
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
            checklistChoiceView: 'select',
            quietHeader: true,
            listAlwaysTable: true,
            singleSubmit: true,
            fontBoost: true,
            hostSeamless: true,
            hostFrameOnRequest: false,
        });
    });

    it('«Белая» — всё включено, тип звонка списком', () => {
        expect(THEME_TRAITS.white.planTypeView).toBe('select');
        expect(THEME_TRAITS.white.flatCards).toBe(true);
        expect(THEME_TRAITS.white.singleSubmit).toBe(true);
    });

    it('«Белая» сливается с карточкой мягко: рамку получает приложение, которое её просит', () => {
        expect(THEME_TRAITS.white).toMatchObject({ hostSeamless: true, hostFrameOnRequest: true });
        expect(themeTraitDataset(THEME_TRAITS.white)).toMatchObject({
            hostSeamless: '',
            hostFrameOnRequest: '',
        });
    });

    it('«Битрикс» сливается строго: атрибута мягкого слияния на <html> нет', () => {
        expect(themeTraitDataset(THEME_TRAITS.bitrix).hostFrameOnRequest).toBeUndefined();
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
            checklistChoiceView: 'select',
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
                hostFrameOnRequest: false,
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

describe('черта checklistChoiceView — справочники чек-листа', () => {
    it.each(CLASSIC)('%s — чипы, как было', scheme => {
        expect(THEME_TRAITS[scheme].checklistChoiceView).toBe('chips');
    });

    it.each([
        'bitrix',
        'white',
        'black',
        'sociopath',
        'coqueta',
        'mediterranean',
        'cristal',
    ] as const)('%s — выпадающий список', scheme => {
        expect(THEME_TRAITS[scheme].checklistChoiceView).toBe('select');
        expect(themeTraitDataset(THEME_TRAITS[scheme]).checklistChoiceView).toBe(
            'select',
        );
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

describe('каталог схем для палитры — одна сетка без групп', () => {
    it('каждая схема — ровно один раз', () => {
        expect([...COLOR_SCHEME_ORDER].sort()).toEqual([...ColorSchemes].sort());
        expect(new Set(COLOR_SCHEME_ORDER).size).toBe(COLOR_SCHEME_ORDER.length);
    });

    it('сначала прежние 14 в прежнем порядке, затем новые', () => {
        expect(COLOR_SCHEME_ORDER.slice(0, CLASSIC.length)).toEqual(CLASSIC);
        expect(COLOR_SCHEME_ORDER.slice(CLASSIC.length)).toEqual([
            'bitrix',
            'white',
            'black',
            'sociopath',
            'coqueta',
            'mediterranean',
            'cristal',
        ]);
    });

    it('ровные ряды и ширина панели под сетку из 7 колонок', () => {
        expect(COLOR_SCHEME_ORDER.length % SCHEME_GRID_COLUMNS).toBe(0);
        expect(PICKER_PANEL_WIDTH_PX).toBe(
            SCHEME_GRID_COLUMNS * 20 + (SCHEME_GRID_COLUMNS - 1) * 6 + 2 * 8 + 2,
        );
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
