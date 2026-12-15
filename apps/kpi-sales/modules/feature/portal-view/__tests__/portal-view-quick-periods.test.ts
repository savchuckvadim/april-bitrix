import { describe, expect, it } from 'vitest';
import type { RootState } from '@/modules/app/model/store';
import { normalizePortalViewResponse } from '../lib/portal-view-normalize';
import { selectQuickPeriodsEnabled } from '../model/portal-view.selectors';

/*
 * «Быстрые периоды в шапке отчёта» — флаг портала из portal-view: по
 * умолчанию выключен, старый сервер без поля — выключен.
 */

const stateWith = (view: unknown): RootState =>
    ({
        portalView: { view: normalizePortalViewResponse({ view }).view },
    }) as unknown as RootState;

describe('quickPeriods из portal-view', () => {
    it('сервер прислал true — включено', () => {
        expect(normalizePortalViewResponse({ view: { quickPeriods: true } }).view)
            .toMatchObject({ quickPeriods: true });
        expect(selectQuickPeriodsEnabled(stateWith({ quickPeriods: true }))).toBe(true);
    });

    it('старый сервер без поля — выключено, поля в настройках нет', () => {
        const view = normalizePortalViewResponse({ view: {} }).view;
        expect(view).not.toHaveProperty('quickPeriods');
        expect(selectQuickPeriodsEnabled(stateWith({}))).toBe(false);
    });

    it('false и не boolean — выключено', () => {
        expect(selectQuickPeriodsEnabled(stateWith({ quickPeriods: false }))).toBe(false);
        expect(selectQuickPeriodsEnabled(stateWith({ quickPeriods: 'true' }))).toBe(false);
        expect(selectQuickPeriodsEnabled(stateWith({ quickPeriods: 1 }))).toBe(false);
    });

    it('ответа нет совсем — выключено', () => {
        expect(normalizePortalViewResponse(null).view).not.toHaveProperty(
            'quickPeriods',
        );
    });
});
