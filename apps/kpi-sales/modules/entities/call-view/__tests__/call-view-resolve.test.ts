import { describe, expect, it } from 'vitest';
import {
    CALL_VIEW_DEFAULTS,
    CALL_VIEW_SETTINGS_DEFAULTS,
    isCallViewMode,
    isCallViewRecommendations,
    resolveCallView,
    resolveCallViewSettings,
    type CallView,
} from '..';

/*
 * Вид разбора приходит с сервера полем `view`. Старый бэкенд поля не
 * присылает — тогда всё как раньше: раскладка полная, ничего не скрыто,
 * рекомендации всем, число в сводке методики есть.
 */

const FULL_VIEW: CallView = {
    mode: 'goal',
    hideScores: true,
    hideBase: true,
    hideChecklists: true,
    recommendations: 'leaders',
    summaryNumber: false,
    recommendationsShown: false,
};

describe('значения по умолчанию', () => {
    it('совпадают с поведением до вида разбора', () => {
        expect(CALL_VIEW_DEFAULTS).toEqual({
            mode: 'full',
            hideScores: false,
            hideBase: false,
            hideChecklists: false,
            recommendations: 'all',
            summaryNumber: true,
            recommendationsShown: true,
        });
    });

    it('настройки по умолчанию — те же, без решения о рекомендациях', () => {
        const { recommendationsShown, ...settings } = CALL_VIEW_DEFAULTS;
        expect(recommendationsShown).toBe(true);
        expect(CALL_VIEW_SETTINGS_DEFAULTS).toEqual(settings);
    });
});

describe('resolveCallView — вид разбора из ответа страницы и списка', () => {
    it('полный вид переносится как есть', () => {
        expect(resolveCallView(FULL_VIEW)).toEqual(FULL_VIEW);
    });

    it.each([
        ['нет поля', undefined],
        ['null', null],
        ['строка', 'full'],
        ['число', 1],
        ['массив', [FULL_VIEW]],
    ])('%s — вид «как раньше»', (_name, raw) => {
        expect(resolveCallView(raw)).toEqual(CALL_VIEW_DEFAULTS);
    });

    it('возвращает новый объект: правка результата не меняет умолчания', () => {
        const view = resolveCallView(undefined);
        view.hideScores = true;
        expect(CALL_VIEW_DEFAULTS.hideScores).toBe(false);
    });

    it('пустой объект — вид «как раньше»', () => {
        expect(resolveCallView({})).toEqual(CALL_VIEW_DEFAULTS);
    });

    it('поле неверного типа заменяется умолчанием, остальные остаются', () => {
        expect(
            resolveCallView({
                ...FULL_VIEW,
                mode: 'compact',
                hideScores: 'true',
                recommendations: 'everyone',
                summaryNumber: 0,
            }),
        ).toEqual({
            ...FULL_VIEW,
            mode: 'full',
            hideScores: false,
            recommendations: 'all',
            summaryNumber: true,
        });
    });

    it('нет решения о рекомендациях — рекомендации показываются, как раньше', () => {
        const raw: Record<string, unknown> = { ...FULL_VIEW };
        delete raw.recommendationsShown;
        expect(resolveCallView(raw).recommendationsShown).toBe(true);
    });

    it('лишние поля не переносятся', () => {
        expect(resolveCallView({ ...FULL_VIEW, extra: 1 })).toEqual(FULL_VIEW);
    });
});

describe('resolveCallViewSettings — настройки из ручки portal-view', () => {
    it('не объект — null: сервер вида разбора ещё не знает', () => {
        expect(resolveCallViewSettings(undefined)).toBeNull();
        expect(resolveCallViewSettings(null)).toBeNull();
        expect(resolveCallViewSettings('full')).toBeNull();
        expect(resolveCallViewSettings([])).toBeNull();
    });

    it('объект — шесть настроек, без решения о рекомендациях для зрителя', () => {
        expect(resolveCallViewSettings(FULL_VIEW)).toEqual({
            mode: 'goal',
            hideScores: true,
            hideBase: true,
            hideChecklists: true,
            recommendations: 'leaders',
            summaryNumber: false,
        });
    });

    it('битые поля — умолчания', () => {
        expect(resolveCallViewSettings({ hideBase: true, mode: 7 })).toEqual({
            ...CALL_VIEW_SETTINGS_DEFAULTS,
            hideBase: true,
        });
    });
});

describe('проверки значений', () => {
    it.each(['full', 'goal'])('«%s» — раскладка', value => {
        expect(isCallViewMode(value)).toBe(true);
    });

    it.each(['', 'FULL', 'compact', null, 1])('«%s» — не раскладка', value => {
        expect(isCallViewMode(value)).toBe(false);
    });

    it.each(['all', 'leaders', 'none'])('«%s» — вариант рекомендаций', value => {
        expect(isCallViewRecommendations(value)).toBe(true);
    });

    it.each(['', 'ALL', 'leader', undefined])('«%s» — не вариант рекомендаций', value => {
        expect(isCallViewRecommendations(value)).toBe(false);
    });
});
