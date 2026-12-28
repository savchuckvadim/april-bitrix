import { describe, expect, it } from 'vitest';
import type { FilterInnerCode } from '@/modules/entities/report/model/types/report/report-type';
import type { SavedReportFilter } from '@/modules/entities/report/lib/api/saved-filter.types';
import { isPortalColumnsSet, startActionsOf } from '../portal-columns.util';

/*
 * Колонки портала по умолчанию на стороне отчёта: с чем он открывается и
 * считается ли сохраняемый выбор личным.
 */

const PORTAL: FilterInnerCode[] = ['call_done', 'presentation_done'];
const ITEMS = [
    { innerCode: 'call_plan' },
    { innerCode: 'call_done' },
    { innerCode: 'presentation_done' },
] as const;

const filter = (actions: string[]): SavedReportFilter => ({
    version: 2,
    actions,
    dates: { mode: 'month' },
    selection: null,
    legacyUserIds: null,
});

describe('startActionsOf — с какими колонками открывается отчёт', () => {
    it('фильтра нет — набор портала', () => {
        expect(
            startActionsOf({ filter: null, defaultActions: PORTAL }),
        ).toEqual(PORTAL);
    });

    it('фильтра нет и набор портала не задан — null, видны все', () => {
        expect(startActionsOf({ filter: null, defaultActions: [] })).toBeNull();
    });

    it('фильтр есть — его колонки, набор портала их не перебивает', () => {
        expect(
            startActionsOf({
                filter: filter(['call_plan']),
                defaultActions: PORTAL,
            }),
        ).toEqual(['call_plan']);
    });
});

describe('isPortalColumnsSet — выбирал ли сотрудник колонки сам', () => {
    it('тот же набор в другом порядке — как у портала', () => {
        expect(
            isPortalColumnsSet(['presentation_done', 'call_done'], PORTAL, ITEMS),
        ).toBe(true);
    });

    it('другой набор — личный выбор', () => {
        expect(isPortalColumnsSet(['call_done'], PORTAL, ITEMS)).toBe(false);
        expect(
            isPortalColumnsSet(
                ['call_plan', 'call_done', 'presentation_done'],
                PORTAL,
                ITEMS,
            ),
        ).toBe(false);
    });

    it('набор портала не задан: отмечены все — как у портала, не все — личный', () => {
        expect(
            isPortalColumnsSet(
                ['call_plan', 'call_done', 'presentation_done'],
                [],
                ITEMS,
            ),
        ).toBe(true);
        expect(isPortalColumnsSet(['call_plan', 'call_done'], [], ITEMS)).toBe(
            false,
        );
    });

    it('в наборе портала есть выключенный показатель — выбор остаётся «как у портала»', () => {
        expect(
            isPortalColumnsSet(PORTAL, [...PORTAL, 'sent_to_decision'], ITEMS),
        ).toBe(true);
    });

    it('список колонок не загружен — наборы сравниваются как есть', () => {
        expect(isPortalColumnsSet(PORTAL, PORTAL, [])).toBe(true);
        expect(isPortalColumnsSet([], [], [])).toBe(true);
        expect(isPortalColumnsSet(['call_done'], [], [])).toBe(false);
    });
});
