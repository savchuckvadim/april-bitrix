import { describe, expect, it } from 'vitest';
import type { PortalViewIndicator, PortalViewTagOption } from '@/modules/feature/portal-view';
import {
    addTagColumn,
    changeTagColumnTag,
    removeTagColumn,
    setClientTypeSplit,
    setTagIndicator,
    setTasksOverdueEnabled,
} from '../report-settings-breakdowns';
import {
    buildSaveBody,
    formFromView,
    isFormDirty,
    type ReportSettingsCatalog,
} from '../report-settings-form';
import { labelsToSave } from '../report-settings-indicators';
import { INDICATORS, portalView } from './report-settings-indicators.fixtures';

/*
 * «Просрочено (задачи)», подколонки по признакам и разрез по типу клиента в
 * форме настроек: в тело сохранения — только изменённое (порядок в наборах
 * не важен), признак без показателей не сохраняется, убранная подколонка
 * признака уходит и из разреза, свои названия колонок, которых форма не
 * даёт, не уходят.
 */

const TAGS: PortalViewTagOption[] = [
    { code: 'taken_to_work', title: 'Взят в работу' },
    { code: 'law_forum', title: 'Юрфорум' },
];

const CATALOG: ReportSettingsCatalog = { badges: [], indicators: INDICATORS };

const SAVED = {
    tagColumns: [{ tag: 'taken_to_work', indicators: ['call_done', 'presentation_done'] }],
    clientTypeSplit: ['call_done', 'call_done__tag__taken_to_work'],
};

describe('«Просрочено (задачи)» в форме', () => {
    it('переключили — в теле только флаг; вернули — изменений нет', () => {
        const current = portalView();
        const on = setTasksOverdueEnabled(formFromView(current), true);
        expect(buildSaveBody(current, on, CATALOG)).toEqual({ tasksOverdueEnabled: true });
        expect(isFormDirty(current, setTasksOverdueEnabled(on, false), CATALOG)).toBe(false);
    });
});

describe('подколонки по признакам в форме', () => {
    it('форма берёт набор из настроек портала копией', () => {
        const current = portalView(SAVED);
        const form = formFromView(current);
        expect(form.tagColumns).toEqual(SAVED.tagColumns);
        form.tagColumns[0]?.indicators.push('x');
        expect(current.tagColumns[0]?.indicators).toEqual(['call_done', 'presentation_done']);
    });

    it('добавили признак без показателей — сохранять нечего', () => {
        const current = portalView();
        const form = addTagColumn(formFromView(current), TAGS);
        expect(form.tagColumns).toEqual([{ tag: 'taken_to_work', indicators: [] }]);
        expect(isFormDirty(current, form, CATALOG)).toBe(false);
    });

    it('добавляется первый свободный признак; свободных нет — как было', () => {
        const once = addTagColumn(formFromView(portalView(SAVED)), TAGS);
        expect(once.tagColumns.map(column => column.tag)).toEqual(['taken_to_work', 'law_forum']);
        expect(addTagColumn(once, TAGS)).toBe(once);
    });

    it('отметили показатель — уходит весь набор без пустых признаков', () => {
        const current = portalView();
        const form = setTagIndicator(addTagColumn(formFromView(current), TAGS), 'taken_to_work', 'call_done', true);
        expect(buildSaveBody(current, form, CATALOG)).toEqual({
            tagColumns: [{ tag: 'taken_to_work', indicators: ['call_done'] }],
        });
    });

    it('тот же набор в другом порядке — изменений нет', () => {
        const current = portalView(SAVED);
        const form = setTagIndicator(
            setTagIndicator(formFromView(current), 'taken_to_work', 'call_done', false),
            'taken_to_work',
            'call_done',
            true,
        );
        // call_done снят из разреза при снятии — вернём, чтобы сравнить только признаки.
        const restored = setClientTypeSplit(form, 'call_done__tag__taken_to_work', true);
        expect(isFormDirty(current, restored, CATALOG)).toBe(false);
    });

    it('сняли показатель у признака — его подколонка уходит и из разреза', () => {
        const current = portalView(SAVED);
        const form = setTagIndicator(formFromView(current), 'taken_to_work', 'call_done', false);
        expect(form.clientTypeSplit).toEqual(['call_done']);
        expect(buildSaveBody(current, form, CATALOG)).toEqual({
            tagColumns: [{ tag: 'taken_to_work', indicators: ['presentation_done'] }],
            clientTypeSplit: ['call_done'],
        });
    });

    it('убрали признак — пустой набор и разрез без его подколонок', () => {
        const current = portalView(SAVED);
        const form = removeTagColumn(formFromView(current), 'taken_to_work');
        expect(buildSaveBody(current, form, CATALOG)).toEqual({
            tagColumns: [],
            clientTypeSplit: ['call_done'],
        });
    });

    it('сменили признак — показатели остаются, подколонки прежнего уходят из разреза', () => {
        const current = portalView(SAVED);
        const form = changeTagColumnTag(formFromView(current), 'taken_to_work', 'law_forum');
        expect(form.tagColumns).toEqual([
            { tag: 'law_forum', indicators: ['call_done', 'presentation_done'] },
        ]);
        expect(form.clientTypeSplit).toEqual(['call_done']);
    });

    it('сменить на признак, уже выбранный в другой строке, нельзя', () => {
        const form = addTagColumn(formFromView(portalView(SAVED)), TAGS);
        expect(changeTagColumnTag(form, 'law_forum', 'taken_to_work')).toBe(form);
    });
});

describe('разрез по типу клиента в форме', () => {
    it('порядок не важен; изменили — уходит весь список', () => {
        const current = portalView(SAVED);
        const reordered = setClientTypeSplit(
            setClientTypeSplit(formFromView(current), 'call_done', false),
            'call_done',
            true,
        );
        expect(isFormDirty(current, reordered, CATALOG)).toBe(false);
        const added = setClientTypeSplit(formFromView(current), 'presentation_done', true);
        expect(buildSaveBody(current, added, CATALOG)).toEqual({
            clientTypeSplit: ['call_done', 'call_done__tag__taken_to_work', 'presentation_done'],
        });
    });
});

describe('свои названия «Просрочено (задачи)» и подколонок', () => {
    const SUB_INDICATORS: PortalViewIndicator[] = [
        ...INDICATORS,
        { key: 'ev:tasks_overdue', group: 'events', name: 'Просрочено (задачи)', factKey: null },
        { key: 'ev:call_done__tag__taken_to_work', group: 'events', name: 'Звонок в т. ч. Взят в работу', factKey: null },
        { key: 'ev:call_done__ct__state', group: 'events', name: 'Звонок: бюджет', factKey: null },
    ];
    const LABELS = {
        'ev:tasks_overdue': 'Просрочки',
        'ev:call_done__tag__taken_to_work': 'Взял в работу',
        'ev:call_done__ct__state': 'Бюджет',
        'call:30': 'Дозвоны',
    };

    it('всё включено — названия уходят', () => {
        const form = setTasksOverdueEnabled(formFromView(portalView(SAVED)), true);
        expect(labelsToSave(LABELS, SUB_INDICATORS, form)).toEqual(LABELS);
    });

    it('выключили просрочки и убрали подколонки — их названия не уходят', () => {
        const form = removeTagColumn(
            setClientTypeSplit(formFromView(portalView(SAVED)), 'call_done', false),
            'taken_to_work',
        );
        expect(labelsToSave(LABELS, SUB_INDICATORS, form)).toEqual({ 'call:30': 'Дозвоны' });
    });
});
