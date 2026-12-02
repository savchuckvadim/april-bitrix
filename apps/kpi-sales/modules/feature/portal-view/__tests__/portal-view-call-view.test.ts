import { describe, expect, it } from 'vitest';
import { CALL_VIEW_SETTINGS_DEFAULTS } from '@/modules/entities/call-view';
import { normalizePortalViewResponse } from '../lib/portal-view-normalize';

/*
 * Вид разбора звонка в ответе «Настроек отчёта» (`view.callView`). Старый
 * сервер поля не присылает — тогда в настройках поля нет совсем, и страница
 * настроек показывает пометку вместо переключателей.
 */

const CALL_VIEW = {
    mode: 'goal',
    hideScores: true,
    hideBase: false,
    hideChecklists: true,
    recommendations: 'leaders',
    summaryNumber: false,
};

describe('normalizePortalViewResponse — вид разбора звонка', () => {
    it('сервер прислал вид разбора — шесть настроек как есть', () => {
        const result = normalizePortalViewResponse({ view: { callView: CALL_VIEW } });
        expect(result.view.callView).toEqual(CALL_VIEW);
    });

    it('старый сервер (поля нет) — поля нет и в настройках', () => {
        const result = normalizePortalViewResponse({ view: { tabsHidden: ['ai'] } });
        expect(result.view).not.toHaveProperty('callView');
    });

    it.each([
        ['null', null],
        ['строка', 'full'],
        ['массив', [CALL_VIEW]],
    ])('вид разбора — %s: поля нет', (_name, callView) => {
        const result = normalizePortalViewResponse({ view: { callView } });
        expect(result.view).not.toHaveProperty('callView');
    });

    it('ответа нет совсем — поля нет', () => {
        expect(normalizePortalViewResponse(undefined).view).not.toHaveProperty('callView');
    });

    it('битые поля вида разбора — по умолчанию, остальные как пришли', () => {
        const result = normalizePortalViewResponse({
            view: { callView: { ...CALL_VIEW, mode: 'compact', hideScores: 'yes' } },
        });
        expect(result.view.callView).toEqual({
            ...CALL_VIEW,
            mode: CALL_VIEW_SETTINGS_DEFAULTS.mode,
            hideScores: CALL_VIEW_SETTINGS_DEFAULTS.hideScores,
        });
    });

    it('пустой объект — настройки по умолчанию (сервер их знает, портал не менял)', () => {
        const result = normalizePortalViewResponse({ view: { callView: {} } });
        expect(result.view.callView).toEqual(CALL_VIEW_SETTINGS_DEFAULTS);
    });

    it('лишнее поле зрителя (recommendationsShown) в настройки не попадает', () => {
        const result = normalizePortalViewResponse({
            view: { callView: { ...CALL_VIEW, recommendationsShown: true } },
        });
        expect(result.view.callView).toEqual(CALL_VIEW);
    });
});
