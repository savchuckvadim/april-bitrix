import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { PortalViewIndicator } from '@/modules/feature/portal-view';
import { normalizePortalViewResponse } from '@/modules/feature/portal-view/lib/portal-view-normalize';
import { TAG_INDICATORS_TEXT } from '../../consts/report-settings-tag-indicators.texts';
import { ReportSettingsTakenToWorkCard } from '../../ui/ReportSettingsTakenToWorkCard';
import {
    buildSaveBody,
    formFromView,
    isFormDirty,
    type ReportSettingsCatalog,
} from '../report-settings-form';
import { setLabel } from '../report-settings-indicators';
import {
    setCommerceType,
    setSentToDecisionEnabled,
    setTakenToWorkEnabled,
} from '../report-settings-tag-indicators';
import { INDICATORS, portalView } from './report-settings-indicators.fixtures';

/*
 * Колонки автоматических признаков на странице «Настройки отчёта»:
 * «Взято в работу» (с выбором, кого считать коммерсами) и «На решение» —
 * переключатели портала; в тело сохранения уходит только изменённое, свои
 * названия выключенных колонок не уходят.
 */

const ALL = ['commerc', 'ip', 'fiz', 'layer'];

const TAG_INDICATORS: PortalViewIndicator[] = [
    { key: 'ev:taken_to_work', group: 'events', name: 'Взято в работу', factKey: null },
    { key: 'ev:taken_to_work__ct__state', group: 'events', name: 'Взято в работу: бюджет', factKey: null },
    { key: 'ev:sent_to_decision', group: 'events', name: 'На решение', factKey: null },
    { key: 'plan:sent_to_decision', group: 'plans', name: 'На решение', factKey: 'ev:sent_to_decision' },
];

const CATALOG: ReportSettingsCatalog = {
    badges: [],
    indicators: [...INDICATORS, ...TAG_INDICATORS],
};

describe('флаги из ответа сервера', () => {
    it('старый сервер — выключено, коммерция — все четыре; мусор — тоже', () => {
        const old = normalizePortalViewResponse({ view: {} }).view;
        expect(old.takenToWorkEnabled).toBe(false);
        expect(old.sentToDecisionEnabled).toBe(false);
        expect(old.takenToWorkCommerceTypes).toEqual(ALL);
        expect(
            normalizePortalViewResponse({
                view: { takenToWorkEnabled: 'yes', takenToWorkCommerceTypes: ['state'] },
            }).view,
        ).toEqual(
            expect.objectContaining({ takenToWorkEnabled: false, takenToWorkCommerceTypes: ALL }),
        );
    });

    it('включённые флаги и свои типы коммерции — как прислал сервер', () => {
        const view = normalizePortalViewResponse({
            view: {
                takenToWorkEnabled: true,
                sentToDecisionEnabled: true,
                takenToWorkCommerceTypes: ['ip', 'commerc', 'ip'],
            },
        }).view;
        expect(view.takenToWorkEnabled).toBe(true);
        expect(view.sentToDecisionEnabled).toBe(true);
        expect(view.takenToWorkCommerceTypes).toEqual(['commerc', 'ip']);
    });
});

describe('форма и сохранение', () => {
    it('включили обе колонки — в теле только флаги; вернули — изменений нет', () => {
        const current = portalView();
        const form = setSentToDecisionEnabled(
            setTakenToWorkEnabled(formFromView(current), true),
            true,
        );
        expect(buildSaveBody(current, form, CATALOG)).toEqual({
            takenToWorkEnabled: true,
            sentToDecisionEnabled: true,
        });
        expect(isFormDirty(current, form, CATALOG)).toBe(true);
        const back = setSentToDecisionEnabled(setTakenToWorkEnabled(form, false), false);
        expect(isFormDirty(current, back, CATALOG)).toBe(false);
    });

    it('коммерция: сняли ИП — в теле новый набор в порядке справочника; последний тип не снимается', () => {
        const current = portalView({ takenToWorkEnabled: true });
        const withoutIp = setCommerceType(formFromView(current), 'ip', false);
        expect(buildSaveBody(current, withoutIp, CATALOG)).toEqual({
            takenToWorkCommerceTypes: ['commerc', 'fiz', 'layer'],
        });
        const back = setCommerceType(withoutIp, 'ip', true);
        expect(back.takenToWorkCommerceTypes).toEqual(ALL);

        const single = formFromView(portalView({ takenToWorkCommerceTypes: ['commerc'] }));
        expect(setCommerceType(single, 'commerc', false)).toBe(single);
    });

    it('выключили «На решение» — свои названия колонки и её плана не уходят (как у звонков по решению)', () => {
        const current = portalView({
            sentToDecisionEnabled: true,
            labels: { 'ev:sent_to_decision': 'Ушли на решение', 'plan:sent_to_decision': 'План' },
        });
        const off = setSentToDecisionEnabled(formFromView(current), false);
        expect(buildSaveBody(current, off, CATALOG)).toEqual({
            sentToDecisionEnabled: false,
        });
    });

    it('включённая «Взято в работу» — своё название корзины разреза сохраняется, выключенная — нет', () => {
        const on = portalView({ takenToWorkEnabled: true });
        const named = setLabel(formFromView(on), 'ev:taken_to_work__ct__state', 'Бюджетники');
        expect(buildSaveBody(on, named, CATALOG)).toEqual({
            labels: { 'ev:taken_to_work__ct__state': 'Бюджетники' },
        });
        const off = portalView();
        const ignored = setLabel(formFromView(off), 'ev:taken_to_work__ct__state', 'Бюджетники');
        expect(buildSaveBody(off, ignored, CATALOG)).toEqual({});
    });
});

describe('карточка «Взято в работу»', () => {
    it('переключатель, все типы коммерции и подсказка — по-русски', () => {
        const html = renderToStaticMarkup(
            createElement(ReportSettingsTakenToWorkCard, {
                enabled: true,
                onChange: () => undefined,
                commerceTypes: ['commerc', 'ip'],
                onCommerceTypeChange: () => undefined,
            }),
        );
        expect(html).toContain(TAG_INDICATORS_TEXT.takenToWork.title);
        for (const name of ['Коммерческие', 'ИП', 'Физлица', 'Адвокаты']) {
            expect(html).toContain(name);
        }
    });
});
