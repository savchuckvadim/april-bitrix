import { describe, expect, it } from 'vitest';
import {
    buildSaveBody,
    formFromView,
    isFormDirty,
    setTabVisible,
    type ReportSettingsCatalog,
} from '../report-settings-form';
import {
    anyPlanColumnsSwitchOn,
    isPlanColumnShown,
    labelDraft,
    labelsToSave,
    resetLabel,
    setDueEnabled,
    setLabel,
    setPlanColumnShown,
    setPlanColumnsSwitch,
} from '../report-settings-indicators';
import {
    INDICATORS,
    INDICATORS_WITH_DUE,
    NO_BREAKDOWNS,
    portalView,
} from './report-settings-indicators.fixtures';

/*
 * Раздел «Показатели»: свои названия, показатели «К исполнению» и колонки
 * планов в форме настроек. Сохраняется только изменённое; свои названия
 * уходят целиком (бэк заменяет набор), без пробелов по краям и без пустых.
 * При выключенных «К исполнению» названия их колонок не уходят.
 */

const CATALOG: ReportSettingsCatalog = { badges: [], indicators: INDICATORS };
const NO_CATALOG: ReportSettingsCatalog = { badges: [], indicators: [] };
/** Каталог портала, где «К исполнению» включено: его показатели в списке. */
const CATALOG_WITH_DUE: ReportSettingsCatalog = { badges: [], indicators: INDICATORS_WITH_DUE };

/** Свои названия всех четырёх колонок «К исполнению». */
const DUE_LABELS = {
    'ev:result_communication_due': 'На сегодня',
    'ev:call_due': 'Звонки на сегодня',
    'ev:site_due': 'Заявки на сегодня',
    'ev:presentation_due': 'Презентации на сегодня',
};

describe('показатели «К исполнению» в форме', () => {
    it('форма берёт флаг из настроек портала', () => {
        expect(formFromView(portalView()).dueEnabled).toBe(false);
        expect(formFromView(portalView({ dueEnabled: true })).dueEnabled).toBe(true);
    });

    it('включить и выключить; исходная форма не меняется', () => {
        const start = formFromView(portalView());
        const on = setDueEnabled(start, true);
        expect(on.dueEnabled).toBe(true);
        expect(setDueEnabled(on, false).dueEnabled).toBe(false);
        expect(start.dueEnabled).toBe(false);
    });

    it('переключили — в теле только флаг; вернули как было — изменений нет', () => {
        const current = portalView();
        const on = setDueEnabled(formFromView(current), true);
        expect(isFormDirty(current, on, CATALOG)).toBe(true);
        expect(buildSaveBody(current, on, CATALOG)).toEqual({ dueEnabled: true });
        expect(isFormDirty(current, setDueEnabled(on, false), CATALOG)).toBe(false);
    });

    it('выключение на портале, где включено, уходит как false', () => {
        const current = portalView({ dueEnabled: true });
        const off = setDueEnabled(formFromView(current), false);
        expect(buildSaveBody(current, off, CATALOG)).toEqual({ dueEnabled: false });
    });

    it('флаг и свои названия уходят одним телом', () => {
        const current = portalView();
        const form = setLabel(setDueEnabled(formFromView(current), true), 'call:30', 'Дозвоны');
        expect(buildSaveBody(current, form, CATALOG)).toEqual({
            labels: { 'call:30': 'Дозвоны' },
            dueEnabled: true,
        });
    });

    it('без каталога флаг всё равно сохраняется — ему проверка по каталогу не нужна', () => {
        const current = portalView();
        const form = setDueEnabled(formFromView(current), true);
        expect(buildSaveBody(current, form, NO_CATALOG)).toEqual({ dueEnabled: true });
    });

    it('при включённом флаге свои названия «К исполнению» уходят вместе с остальными', () => {
        const current = portalView({ dueEnabled: true });
        const form = setLabel(formFromView(current), 'ev:call_due', 'Звонки на сегодня');
        expect(buildSaveBody(current, form, CATALOG_WITH_DUE)).toEqual({
            labels: { 'ev:call_due': 'Звонки на сегодня' },
        });
    });

    it('выключили флаг и переименовали другое — названия «К исполнению» в тело не попадают', () => {
        // Иначе бэк без этих показателей отклонил бы весь запрос (400).
        const current = portalView({ dueEnabled: true, labels: DUE_LABELS });
        const form = setLabel(
            setDueEnabled(formFromView(current), false),
            'call:30',
            'Дозвоны',
        );
        expect(buildSaveBody(current, form, CATALOG_WITH_DUE)).toEqual({
            labels: { 'call:30': 'Дозвоны' },
            dueEnabled: false,
        });
    });

    it('только выключили флаг — уходит один флаг, сохранённые названия «К исполнению» не трогаются', () => {
        const current = portalView({ dueEnabled: true, labels: DUE_LABELS });
        const form = setDueEnabled(formFromView(current), false);
        expect(buildSaveBody(current, form, CATALOG_WITH_DUE)).toEqual({ dueEnabled: false });
    });

    it('флаг выключен, набрали название колонки «К исполнению» — изменением не считается', () => {
        const current = portalView({ dueEnabled: false });
        const form = setLabel(formFromView(current), 'ev:site_due', 'Заявки на сегодня');
        expect(isFormDirty(current, form, CATALOG_WITH_DUE)).toBe(false);
        expect(buildSaveBody(current, form, CATALOG_WITH_DUE)).toEqual({});
    });
});

describe('свои названия в форме', () => {
    it('поле хранит набранное как есть, пробелы убираются только при сохранении', () => {
        const form = setLabel(formFromView(portalView()), 'call:30', '  Дозвоны ');
        expect(labelDraft(form, 'call:30')).toBe('  Дозвоны ');
        expect(labelDraft(form, 'call:all')).toBe('');
    });

    it('пустое поле — своего названия нет', () => {
        const start = formFromView(portalView({ labels: { 'call:30': 'Дозвоны' } }));
        expect(setLabel(start, 'call:30', '').labels).toEqual({});
    });

    it('длиннее 60 знаков — обрезается', () => {
        const form = setLabel(formFromView(portalView()), 'call:30', 'я'.repeat(70));
        expect(labelDraft(form, 'call:30')).toHaveLength(60);
    });

    it('«вернуть исходное» убирает своё название, остальные остаются', () => {
        const start = formFromView(
            portalView({ labels: { 'call:30': 'Дозвоны', 'ev:presentation_done': 'Встреча' } }),
        );
        expect(resetLabel(start, 'call:30').labels).toEqual({
            'ev:presentation_done': 'Встреча',
        });
        expect(resetLabel(start, 'call:all').labels).toEqual(start.labels);
    });

    it('исходная форма не меняется', () => {
        const start = formFromView(portalView({ labels: { 'call:30': 'Дозвоны' } }));
        setLabel(start, 'call:all', 'Все');
        resetLabel(start, 'call:30');
        expect(start.labels).toEqual({ 'call:30': 'Дозвоны' });
    });
});

describe('колонки планов в форме', () => {
    it('переключатели вкладок', () => {
        const start = formFromView(portalView());
        expect(anyPlanColumnsSwitchOn(start)).toBe(false);
        const merged = setPlanColumnsSwitch(start, 'plansMerged', true);
        expect(merged).toMatchObject({
            plansEvents: false,
            plansMerged: true,
            plansCallings: false,
        });
        expect(anyPlanColumnsSwitchOn(merged)).toBe(true);
        expect(anyPlanColumnsSwitchOn(setPlanColumnsSwitch(merged, 'plansMerged', false))).toBe(
            false,
        );
    });

    it('выключить и снова включить колонку плана', () => {
        const start = formFromView(portalView());
        expect(isPlanColumnShown(start, 'calls_over_30s')).toBe(true);
        const hidden = setPlanColumnShown(start, 'calls_over_30s', false);
        expect(hidden.planColumnsHidden).toEqual(['calls_over_30s']);
        expect(isPlanColumnShown(hidden, 'calls_over_30s')).toBe(false);
        expect(setPlanColumnShown(hidden, 'calls_over_30s', true).planColumnsHidden).toEqual([]);
    });

    it('повторное выключение не плодит дубли', () => {
        const form = setPlanColumnShown(
            setPlanColumnShown(formFromView(portalView()), 'calls_done', false),
            'calls_done',
            false,
        );
        expect(form.planColumnsHidden).toEqual(['calls_done']);
    });
});

describe('labelsToSave — свои названия к сохранению', () => {
    const ALL_ON = { dueEnabled: true, decisionCallsEnabled: true, ...NO_BREAKDOWNS };

    it('пробелы по краям убраны, пустые и пробельные — не названия', () => {
        expect(
            labelsToSave(
                { 'call:30': '  Дозвоны ', 'call:all': '', 'ev:presentation_done': '   ' },
                INDICATORS,
                ALL_ON,
            ),
        ).toEqual({ 'call:30': 'Дозвоны' });
    });

    it('ключ не из каталога (показатель убран с портала) не уходит', () => {
        expect(
            labelsToSave(
                { 'ev:gone': 'Старое', 'plan:calls_over_30s': 'План' },
                INDICATORS,
                ALL_ON,
            ),
        ).toEqual({ 'plan:calls_over_30s': 'План' });
    });

    it('без каталога сохранять нечего', () => {
        expect(labelsToSave({ 'call:30': 'Дозвоны' }, [], ALL_ON)).toEqual({});
    });

    it('«К исполнению» включено — названия всех его колонок уходят', () => {
        expect(labelsToSave(DUE_LABELS, INDICATORS_WITH_DUE, ALL_ON)).toEqual(DUE_LABELS);
    });

    it('«К исполнению» выключено — его ключи не уходят, даже если они в каталоге', () => {
        expect(
            labelsToSave({ ...DUE_LABELS, 'call:30': 'Дозвоны' }, INDICATORS_WITH_DUE, {
                dueEnabled: false,
                decisionCallsEnabled: true,
                ...NO_BREAKDOWNS,
            }),
        ).toEqual({ 'call:30': 'Дозвоны' });
    });
});

describe('isFormDirty и buildSaveBody — раздел «Показатели»', () => {
    it('нетронутая форма: изменений нет, тело пустое', () => {
        const current = portalView({
            labels: { 'call:30': 'Дозвоны' },
            plansEvents: true,
            planColumnsHidden: ['calls_done'],
        });
        const form = formFromView(current);
        expect(isFormDirty(current, form, CATALOG)).toBe(false);
        expect(buildSaveBody(current, form, CATALOG)).toEqual({});
    });

    it('название сравнивается после обрезки пробелов', () => {
        const current = portalView({ labels: { 'call:30': 'Дозвоны' } });
        const form = setLabel(formFromView(current), 'call:30', '  Дозвоны  ');
        expect(isFormDirty(current, form, CATALOG)).toBe(false);
    });

    it('пробельное название равно отсутствию своего', () => {
        const current = portalView();
        const form = setLabel(formFromView(current), 'call:30', '   ');
        expect(isFormDirty(current, form, CATALOG)).toBe(false);
        expect(buildSaveBody(current, form, CATALOG)).toEqual({});
    });

    it('изменённое название: уходит весь набор, очищенный', () => {
        const current = portalView({ labels: { 'call:30': 'Дозвоны' } });
        const form = setLabel(formFromView(current), 'ev:presentation_plan', ' Назначенная  ');
        expect(isFormDirty(current, form, CATALOG)).toBe(true);
        expect(buildSaveBody(current, form, CATALOG)).toEqual({
            labels: { 'call:30': 'Дозвоны', 'ev:presentation_plan': 'Назначенная' },
        });
    });

    it('«вернуть исходное» последнего своего названия — пустой набор', () => {
        const current = portalView({ labels: { 'call:30': 'Дозвоны' } });
        const form = resetLabel(formFromView(current), 'call:30');
        expect(buildSaveBody(current, form, CATALOG)).toEqual({ labels: {} });
    });

    it('сохранённое название не из каталога изменением не считается и с набором не уходит', () => {
        const current = portalView({ labels: { 'ev:gone': 'Старое', 'call:30': 'Дозвоны' } });
        expect(isFormDirty(current, formFromView(current), CATALOG)).toBe(false);
        const form = setLabel(formFromView(current), 'call:all', 'Все');
        expect(buildSaveBody(current, form, CATALOG)).toEqual({
            labels: { 'call:30': 'Дозвоны', 'call:all': 'Все' },
        });
    });

    it('без каталога названия не уходят: проверить их бэку не по чему', () => {
        const current = portalView({ labels: { 'call:30': 'Дозвоны' } });
        const form = setLabel(formFromView(current), 'call:30', 'Другое');
        expect(isFormDirty(current, form, NO_CATALOG)).toBe(false);
        expect(buildSaveBody(current, form, NO_CATALOG)).toEqual({});
    });

    it('переключатель вкладки — только он', () => {
        const current = portalView({ plansEvents: true });
        const form = setPlanColumnsSwitch(
            setPlanColumnsSwitch(formFromView(current), 'plansCallings', true),
            'plansEvents',
            false,
        );
        expect(buildSaveBody(current, form, CATALOG)).toEqual({
            plansEvents: false,
            plansCallings: true,
        });
    });

    it('переключатель вернули как было — изменений нет', () => {
        const current = portalView();
        const form = setPlanColumnsSwitch(
            setPlanColumnsSwitch(formFromView(current), 'plansMerged', true),
            'plansMerged',
            false,
        );
        expect(isFormDirty(current, form, CATALOG)).toBe(false);
    });

    it('скрытые колонки планов: сравнение без учёта порядка', () => {
        const current = portalView({ planColumnsHidden: ['calls_done', 'offers_sent'] });
        const reordered = { ...formFromView(current), planColumnsHidden: ['offers_sent', 'calls_done'] };
        expect(isFormDirty(current, reordered, CATALOG)).toBe(false);
        const shown = setPlanColumnShown(reordered, 'calls_done', true);
        expect(buildSaveBody(current, shown, CATALOG)).toEqual({
            planColumnsHidden: ['offers_sent'],
        });
    });

    it('всё сразу — вместе с вкладками отчёта', () => {
        const current = portalView();
        let form = formFromView(current);
        form = setTabVisible(form, 'finance', false);
        form = setLabel(form, 'plan:calls_over_30s', 'План');
        form = setPlanColumnsSwitch(form, 'plansMerged', true);
        form = setPlanColumnShown(form, 'presentations_done', false);
        expect(buildSaveBody(current, form, CATALOG)).toEqual({
            tabsHidden: ['finance'],
            labels: { 'plan:calls_over_30s': 'План' },
            plansMerged: true,
            planColumnsHidden: ['presentations_done'],
        });
    });

    it('тело не делит набор и список с формой', () => {
        const current = portalView();
        const form = setPlanColumnShown(
            setLabel(formFromView(current), 'call:30', 'Дозвоны'),
            'calls_done',
            false,
        );
        const body = buildSaveBody(current, form, CATALOG);
        body.planColumnsHidden?.push('x');
        if (body.labels) body.labels['call:all'] = 'x';
        expect(form.planColumnsHidden).toEqual(['calls_done']);
        expect(form.labels).toEqual({ 'call:30': 'Дозвоны' });
    });
});
