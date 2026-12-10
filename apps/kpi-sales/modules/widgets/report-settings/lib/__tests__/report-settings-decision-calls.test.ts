import { describe, expect, it } from 'vitest';
import type { PortalViewIndicator } from '@/modules/feature/portal-view';
import {
    buildSaveBody,
    formFromView,
    isFormDirty,
    type ReportSettingsCatalog,
} from '../report-settings-form';
import { labelsToSave, setDecisionCallsEnabled } from '../report-settings-indicators';
import { INDICATORS, NO_BREAKDOWNS, portalView } from './report-settings-indicators.fixtures';

/*
 * «Звонки по решению отдельно» в форме настроек: флаг из настроек портала,
 * в тело сохранения уходит только изменение; при выключении названия их
 * колонок и плана не уходят (бэк без этих показателей отклонил бы набор).
 */

/** Каталог портала, где звонки по решению уже отдельно: колонки и план. */
const DECISION_INDICATORS: PortalViewIndicator[] = [
    { key: 'ev:call_in_progress_plan', group: 'events', name: 'План Звонок по решению', factKey: null },
    { key: 'ev:call_in_progress_done', group: 'events', name: 'Звонок по решению', factKey: null },
    {
        key: 'plan:decision_calls',
        group: 'plans',
        name: 'Звонки по решению',
        factKey: 'ev:call_in_progress_done',
    },
];
const CATALOG: ReportSettingsCatalog = {
    badges: [],
    indicators: [...INDICATORS, ...DECISION_INDICATORS],
};

const DECISION_LABELS = {
    'ev:call_in_progress_plan': 'На решение',
    'plan:decision_calls': 'План на решение',
};

describe('звонки по решению отдельно в форме', () => {
    it('форма берёт флаг из настроек портала', () => {
        expect(formFromView(portalView()).decisionCallsEnabled).toBe(false);
        expect(
            formFromView(portalView({ decisionCallsEnabled: true })).decisionCallsEnabled,
        ).toBe(true);
    });

    it('переключили — в теле только флаг; вернули как было — изменений нет', () => {
        const current = portalView();
        const on = setDecisionCallsEnabled(formFromView(current), true);
        expect(isFormDirty(current, on, CATALOG)).toBe(true);
        expect(buildSaveBody(current, on, CATALOG)).toEqual({ decisionCallsEnabled: true });
        expect(isFormDirty(current, setDecisionCallsEnabled(on, false), CATALOG)).toBe(false);
    });

    it('выключение вместе с названиями — уходит флаг, названия колонок и плана отброшены', () => {
        const current = portalView({ decisionCallsEnabled: true, labels: DECISION_LABELS });
        const off = setDecisionCallsEnabled(formFromView(current), false);
        expect(buildSaveBody(current, off, CATALOG)).toEqual({ decisionCallsEnabled: false });
    });

    it('labelsToSave: включено — названия уходят; выключено — нет, остальные остаются', () => {
        const labels = { ...DECISION_LABELS, 'call:30': 'Дозвоны' };
        expect(
            labelsToSave(labels, CATALOG.indicators, {
                dueEnabled: false,
                decisionCallsEnabled: true,
                ...NO_BREAKDOWNS,
            }),
        ).toEqual(labels);
        expect(
            labelsToSave(labels, CATALOG.indicators, {
                dueEnabled: true,
                decisionCallsEnabled: false,
                ...NO_BREAKDOWNS,
            }),
        ).toEqual({ 'call:30': 'Дозвоны' });
    });
});
