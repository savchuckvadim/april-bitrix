import { describe, expect, it } from 'vitest';
import type { RTableAction, RTableRow } from '@workspace/april-ui';
import {
    REPORT_COLUMN_FILL_CELL_CLASS,
    REPORT_COLUMN_FILL_HEADER_CLASS,
    REPORT_TABLE_VIEW_DEFAULTS,
    type ReportTableViewSettings,
} from '../consts/report-table-view.consts';
import { buildReportColumnGroups } from '../lib/report-column-groups.util';
import { reportColumnHeaderContent } from '../lib/report-column-header.util';
import {
    defaultIconOfKey,
    reportColumnKey,
    reportColumnShortLabel,
} from '../lib/report-column-spec.util';
import { applyReportTableView } from '../lib/report-table-view.util';

/*
 * Вид таблиц отчёта: группы колонок — по кодам (не по названиям), колонка
 * плана — в группе своего факта, подколонки — в группе базы; короткие
 * названия и иконки по коду; заливка по ключу колонки; без личных настроек
 * — закрепления и группы, шапка как раньше.
 */

const col = (
    code: string | undefined,
    name = code ?? 'Без кода',
): RTableAction => ({
    name,
    value: 1,
    ...(code === undefined ? {} : { code }),
});

const row = (actions: RTableAction[]): RTableRow => ({
    id: 7,
    name: 'Иванова',
    actions,
});

const settings = (
    patch: Partial<ReportTableViewSettings> = {},
): ReportTableViewSettings => ({
    ...REPORT_TABLE_VIEW_DEFAULTS,
    ...patch,
});

describe('группы колонок', () => {
    it('сводные, «К исполнению», звонок с планом и подколонками, презентация, документы', () => {
        const actions = [
            col('result_communication_plan'),
            col('result_communication_done'),
            col('result_communication_due'),
            col('call_due'),
            col('call_plan'),
            col('plan:calls_done', 'План: Звонок'),
            col('call_done'),
            col(
                'call_done__tag__taken_to_work',
                'Звонок в т. ч. Взят в работу',
            ),
            col('call_done__ct__state'),
            col('call_done__ct__unset'),
            col('presentation_plan'),
            col('presentation_done'),
            col('ev_offer_act_send'),
            col('ev_contract_act_send'),
            col('tasks_overdue'),
        ];
        expect(
            buildReportColumnGroups(actions).map(({ label, span }) => [
                label,
                span,
            ]),
        ).toEqual([
            ['Коммуникации', 2],
            ['К исполнению', 2],
            ['Звонок', 6],
            ['Презентация', 2],
            ['Документы', 2],
            [null, 1],
        ]);
    });

    it('объединённый отчёт: бакеты звонков — своей группой', () => {
        const actions = [
            col('all'),
            col('30'),
            col('presentation_done'),
            col('ev_success_done'),
        ];
        expect(
            buildReportColumnGroups(actions).map(group => group.label),
        ).toEqual(['Звонки по длительности', 'Презентация', 'Итоги сделки']);
    });

    it('группа — по коду, а не по названию: переименованная колонка остаётся в группе', () => {
        const groups = buildReportColumnGroups([
            col('call_plan', 'Дозвоны'),
            col('call_done', 'Встречи'),
        ]);
        expect(groups).toEqual([{ key: 'call-0', label: 'Звонок', span: 2 }]);
    });

    it('ни одной известной колонки — групп нет (шапка однострочная)', () => {
        expect(buildReportColumnGroups([col(undefined), col('нечто')])).toEqual(
            [],
        );
    });
});

describe('короткие названия и иконки', () => {
    it('по коду; подколонка признака — «в т. ч. …», корзина — её название', () => {
        expect(
            reportColumnShortLabel(col('call_done', 'Звонок совершен')),
        ).toBe('Факт');
        expect(
            reportColumnShortLabel(col('plan:calls_done', 'План: Звонок')),
        ).toBe('Цель');
        expect(reportColumnShortLabel(col('presentation_due'))).toBe(
            'Презентации',
        );
        expect(
            reportColumnShortLabel(
                col('call_done__tag__law_forum', 'Звонок в т. ч. Юрфорум'),
            ),
        ).toBe('в т. ч. Юрфорум');
        expect(reportColumnShortLabel(col('call_done__ct__unset'))).toBe(
            'тип не задан',
        );
        expect(reportColumnShortLabel(col('600'))).toBe('> 10 мин');
        expect(reportColumnShortLabel(col('нечто', 'Своё'))).toBe('Своё');
    });

    it('ключ колонки — как у своих названий', () => {
        expect(reportColumnKey('call_done')).toBe('ev:call_done');
        expect(reportColumnKey('30')).toBe('call:30');
        expect(reportColumnKey('plan:calls_done')).toBe('plan:calls_done');
    });

    it('иконка по типу показателя', () => {
        expect(defaultIconOfKey('ev:call_done')).toBe('call');
        expect(defaultIconOfKey('ev:presentation_plan')).toBe('scheduled');
        expect(defaultIconOfKey('ev:ev_invoice_act_send')).toBe('document');
        expect(defaultIconOfKey('ev:ev_success_done')).toBe('sale');
        expect(defaultIconOfKey('ev:ev_supply_done')).toBe('supply');
        expect(defaultIconOfKey('ev:call_due')).toBe('call');
        expect(defaultIconOfKey('ev:result_communication_due')).toBe('due');
        expect(defaultIconOfKey('plan:calls_done')).toBe('target');
        expect(defaultIconOfKey('call:all')).toBe('call');
        expect(defaultIconOfKey('ev:presentation_done__ct__state')).toBe(
            'budget',
        );
        expect(defaultIconOfKey('ev:нечто')).toBeNull();
    });

    it('шапка: полные названия — как раньше; короткие — текст; иконки — своя или по типу', () => {
        const action = col('call_done', 'Звонок совершен');
        expect(reportColumnHeaderContent(action, settings())).toBeNull();
        expect(
            reportColumnHeaderContent(
                action,
                settings({ headerMode: 'short' }),
            ),
        ).toEqual({
            label: 'Факт',
            icon: null,
        });
        expect(
            reportColumnHeaderContent(
                action,
                settings({ headerMode: 'icons' }),
            ),
        ).toEqual({
            label: 'Факт',
            icon: 'call',
        });
        expect(
            reportColumnHeaderContent(
                action,
                settings({
                    headerMode: 'icons',
                    icons: { 'ev:call_done': 'target' },
                }),
            ),
        ).toEqual({ label: 'Факт', icon: 'target' });
        // неизвестная колонка в режиме иконок — текстом
        expect(
            reportColumnHeaderContent(
                col('нечто', 'Своё'),
                settings({ headerMode: 'icons' }),
            ),
        ).toEqual({ label: 'Своё', icon: null });
    });
});

describe('applyReportTableView', () => {
    const rows = [
        row([
            {
                ...col('plan:calls_done'),
                cellClassName: 'bg-info/10',
                headerClassName: 'bg-info/15',
            },
            col('call_done'),
            col('presentation_done'),
        ]),
    ];

    it('без личных настроек: закрепления и группы, плотность прежняя, строки те же', () => {
        const view = applyReportTableView(rows, settings(), { groups: true });
        expect(view.layout).toEqual({
            stickyFirstColumn: true,
            stickyHeader: true,
            columnGroups: [
                { key: 'call-0', label: 'Звонок', span: 2 },
                { key: 'presentation-2', label: 'Презентация', span: 1 },
            ],
        });
        expect(view.rows).toEqual(rows);
    });

    it('группы выключены (таблица звонков) — без columnGroups', () => {
        expect(
            applyReportTableView(rows, settings(), { groups: false }).layout,
        ).not.toHaveProperty('columnGroups');
    });

    it('короткие названия и иконки — компактная плотность', () => {
        expect(
            applyReportTableView(rows, settings({ headerMode: 'icons' }), {
                groups: false,
            }).layout.density,
        ).toBe('compact');
    });

    it('заливка — у отмеченных колонок (поверх планового фона); входные строки не меняются', () => {
        const view = applyReportTableView(
            rows,
            settings({ filled: ['plan:calls_done', 'ev:presentation_done'] }),
            { groups: false },
        );
        const [plan, fact, presentation] = view.rows[0]?.actions ?? [];
        expect(plan?.cellClassName).toBe(REPORT_COLUMN_FILL_CELL_CLASS);
        expect(plan?.headerClassName).toBe(REPORT_COLUMN_FILL_HEADER_CLASS);
        expect(fact?.cellClassName).toBeUndefined();
        expect(presentation?.cellClassName).toBe(REPORT_COLUMN_FILL_CELL_CLASS);
        expect(rows[0]?.actions[2]?.cellClassName).toBeUndefined();
    });
});
