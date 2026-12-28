import { describe, expect, it } from 'vitest';
import type { CallViewSettings } from '@/modules/entities/call-view';
import type { PortalViewSettings } from '@/modules/feature/portal-view';
import {
    CALL_VIEW_MODE_OPTIONS,
    CALL_VIEW_RECOMMENDATION_OPTIONS,
    CALL_VIEW_SWITCHES,
    callViewChanges,
    callViewFormFromView,
    callViewSwitchPatch,
    setCallView,
} from '../report-settings-call-view';
import { buildSaveBody, formFromView, isFormDirty } from '../report-settings-form';

/*
 * «Вид разбора звонка» на странице настроек: шесть настроек из ответа
 * portal-view в форму и обратно — в сохранение уходят только изменённые
 * поля. Старый сервер настроек не знает: в форме null, в сохранение ничего.
 */

const CALL_VIEW: CallViewSettings = {
    mode: 'full',
    hideScores: false,
    hideBase: false,
    hideChecklists: false,
    recommendations: 'all',
    summaryNumber: true,
};

const view = (patch: Partial<PortalViewSettings> = {}): PortalViewSettings => ({
    tabsHidden: [],
    chartsEnabled: true,
    badgesMain: [],
    labels: {},
    plansEvents: false,
    plansMerged: false,
    plansCallings: false,
    airtimeMerged: false,
    planColumnsHidden: [],
    dueEnabled: false,
    decisionCallsEnabled: false,
    tasksOverdueEnabled: false,
    takenToWorkEnabled: false,
    takenToWorkCommerceTypes: ['commerc', 'ip', 'fiz', 'layer'],
    sentToDecisionEnabled: false,
    tagColumns: [],
    clientTypeSplit: [],
    tableGroups: false,
    tableHeaderMode: 'full',
    defaultColumns: [],
    columnsForAllAt: null,
    updatedBy: null,
    updatedAt: null,
    ...patch,
});

const CATALOG = { badges: [], indicators: [] };

describe('callViewFormFromView — из настроек в форму', () => {
    it('сервер прислал вид разбора — копия в форме', () => {
        const source = view({ callView: { ...CALL_VIEW, hideScores: true } });
        const form = callViewFormFromView(source);
        expect(form.callView).toEqual({ ...CALL_VIEW, hideScores: true });
        expect(form.callView).not.toBe(source.callView);
    });

    it('старый сервер — null', () => {
        expect(callViewFormFromView(view()).callView).toBeNull();
        expect(formFromView(view()).callView).toBeNull();
    });
});

describe('setCallView — правка формы', () => {
    it('меняет только переданное', () => {
        const form = formFromView(view({ callView: CALL_VIEW }));
        const next = setCallView(form, { recommendations: 'leaders' });
        expect(next.callView).toEqual({ ...CALL_VIEW, recommendations: 'leaders' });
        expect(form.callView).toEqual(CALL_VIEW);
    });

    it('старый сервер — форма не меняется', () => {
        const form = formFromView(view());
        expect(setCallView(form, { hideScores: true })).toBe(form);
    });
});

describe('callViewSwitchPatch — переключатели', () => {
    it.each(CALL_VIEW_SWITCHES)('«%s» — правка одного поля', flag => {
        expect(callViewSwitchPatch(flag, true)).toEqual({ [flag]: true });
        expect(callViewSwitchPatch(flag, false)).toEqual({ [flag]: false });
    });

    it('переключателей четыре: три «скрыть» и число в итоге по методике', () => {
        expect([...CALL_VIEW_SWITCHES]).toEqual([
            'hideScores',
            'hideBase',
            'hideChecklists',
            'summaryNumber',
        ]);
    });
});

describe('варианты выбора', () => {
    it('раскладка: «Полный» и «От цели»', () => {
        expect(CALL_VIEW_MODE_OPTIONS).toEqual([
            { value: 'full', label: 'Полный' },
            { value: 'goal', label: 'От цели' },
        ]);
    });

    it('рекомендации: всем, только руководителям, никому', () => {
        expect(CALL_VIEW_RECOMMENDATION_OPTIONS).toEqual([
            { value: 'all', label: 'Всем' },
            { value: 'leaders', label: 'Только руководителям' },
            { value: 'none', label: 'Никому' },
        ]);
    });
});

describe('callViewChanges / buildSaveBody — что уходит в сохранение', () => {
    const saved = view({ callView: CALL_VIEW });

    it('ничего не менялось — вида разбора в сохранении нет, форма не «грязная»', () => {
        const form = formFromView(saved);
        expect(callViewChanges(saved, form)).toEqual({});
        expect(buildSaveBody(saved, form, CATALOG)).toEqual({});
        expect(isFormDirty(saved, form, CATALOG)).toBe(false);
    });

    it('изменённые поля — только они', () => {
        const form = setCallView(formFromView(saved), {
            mode: 'goal',
            hideScores: true,
            summaryNumber: false,
        });
        expect(buildSaveBody(saved, form, CATALOG)).toEqual({
            callView: { mode: 'goal', hideScores: true, summaryNumber: false },
        });
        expect(isFormDirty(saved, form, CATALOG)).toBe(true);
    });

    it('каждое поле по отдельности', () => {
        const patches: Partial<CallViewSettings>[] = [
            { mode: 'goal' },
            { hideScores: true },
            { hideBase: true },
            { hideChecklists: true },
            { recommendations: 'none' },
            { summaryNumber: false },
        ];
        for (const patch of patches) {
            const form = setCallView(formFromView(saved), patch);
            expect(callViewChanges(saved, form)).toEqual({ callView: patch });
        }
    });

    it('вернули как было — сохранять нечего', () => {
        const changed = setCallView(formFromView(saved), { hideBase: true });
        const back = setCallView(changed, { hideBase: false });
        expect(callViewChanges(saved, back)).toEqual({});
    });

    it('вместе с другими разделами — все правки одним телом', () => {
        const form = setCallView(
            { ...formFromView(saved), chartsEnabled: false },
            { recommendations: 'leaders' },
        );
        expect(buildSaveBody(saved, form, CATALOG)).toEqual({
            chartsEnabled: false,
            callView: { recommendations: 'leaders' },
        });
    });

    it('старый сервер — вида разбора в сохранении нет никогда', () => {
        const old = view();
        const form = { ...formFromView(old), callView: { ...CALL_VIEW, hideScores: true } };
        expect(callViewChanges(old, form)).toEqual({});
    });
});
