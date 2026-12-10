import { describe, expect, it } from 'vitest';
import { NEUTRAL_ACTION_COLOR, colorOfAction } from '../lib/colors';
import type { Filter, FilterInnerCode, KPI } from '../model/types/report/report-type';

/*
 * Цвет показателя — по его коду, не по месту среди колонок: у порталов без
 * «К исполнению» или без заявки с сайта колонок меньше, и цвета соседних
 * не должны съезжать. Неизвестный код — нейтральный цвет. В среде node
 * токенов темы нет, поэтому цвета — из словаря.
 */

const kpi = (innerCode: FilterInnerCode): KPI => ({
    id: 1,
    count: 0,
    action: { innerCode } as Filter,
});

/** Колонки отчёта, как отдаёт бэк: сводные → «К исполнению» → действия. */
const FULL_REPORT: KPI[] = [
    kpi('result_communication_plan'),
    kpi('result_communication_done'),
    kpi('result_communication_due'),
    kpi('call_due'),
    kpi('site_due'),
    kpi('presentation_due'),
    kpi('call_plan'),
    kpi('call_done'),
    kpi('call_in_progress_plan'),
    kpi('call_in_progress_done'),
    kpi('site_plan'),
    kpi('site_done'),
    kpi('presentation_plan'),
    kpi('presentation_done'),
    kpi('ev_supply_done'),
    kpi('ev_success_done'),
    kpi('tasks_overdue'),
];

/**
 * Тот же портал без заявки с сайта, без «К исполнению» и без отдельных
 * звонков по решению (настройки выключены).
 */
const SHORT_REPORT: KPI[] = FULL_REPORT.filter(
    item =>
        !item.action.innerCode.startsWith('site_') &&
        !item.action.innerCode.startsWith('call_in_progress_') &&
        !item.action.innerCode.endsWith('_due'),
);

const colorsByCode = (report: readonly KPI[]): Record<string, string> =>
    Object.fromEntries(
        report.map(item => [item.action.innerCode, colorOfAction(item.action.innerCode)]),
    );

describe('colorOfAction', () => {
    it('цвет колонки не зависит от соседних колонок', () => {
        const full = colorsByCode(FULL_REPORT);
        const short = colorsByCode(SHORT_REPORT);
        for (const code of Object.keys(short)) {
            expect(short[code]).toBe(full[code]);
        }
        expect(short.presentation_done).toBe(colorOfAction('presentation_done'));
    });

    it('у соседних колонок одного блока цвета разные', () => {
        const colors = Object.values(colorsByCode(FULL_REPORT));
        expect(new Set(colors).size).toBe(colors.length);
    });

    it('известный код — цвет из словаря, не нейтральный', () => {
        expect(colorOfAction('site_done')).toBe('rgba(132, 204, 22, 1)');
        expect(colorOfAction('presentation_done')).not.toBe(NEUTRAL_ACTION_COLOR);
    });

    it('неизвестный код — нейтральный цвет', () => {
        expect(colorOfAction('something_new')).toBe(NEUTRAL_ACTION_COLOR);
        expect(colorOfAction('')).toBe(NEUTRAL_ACTION_COLOR);
    });

    it('служебные имена объекта не считаются кодами', () => {
        expect(colorOfAction('toString')).toBe(NEUTRAL_ACTION_COLOR);
        expect(colorOfAction('constructor')).toBe(NEUTRAL_ACTION_COLOR);
    });
});
