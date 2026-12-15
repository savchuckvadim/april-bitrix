import { describe, expect, it } from 'vitest';
import type { RootState } from '@/modules/app/model/store';
import {
    REPORT_TABLE_PERSONAL_DEFAULTS,
    REPORT_TABLE_PORTAL_DEFAULTS,
    type ReportTablePersonalSettings,
    type ReportTablePortalDefaults,
} from '../consts/report-table-view.consts';
import {
    hasPersonalTableView,
    resolveReportTableView,
} from '../lib/report-table-view-resolve.util';
import { selectReportTableView } from '../model/report-table-view.selectors';

/*
 * Действующий вид таблиц (решение владельца 15.12): по умолчанию у всех
 * групп нет и шапка полная; вид портала — для тех, кто не выбирал свой;
 * личный выбор сотрудника главнее; «Как у портала» — снова вид портала.
 */

const personal = (
    patch: Partial<ReportTablePersonalSettings> = {},
): ReportTablePersonalSettings => ({
    ...REPORT_TABLE_PERSONAL_DEFAULTS,
    ...patch,
});

const PORTAL_ICONS_GROUPS: ReportTablePortalDefaults = {
    headerMode: 'icons',
    groups: true,
};

describe('resolveReportTableView', () => {
    it('никто ничего не задавал — групп нет, полные названия', () => {
        expect(
            resolveReportTableView(personal(), REPORT_TABLE_PORTAL_DEFAULTS),
        ).toEqual({ headerMode: 'full', groups: false, icons: {}, filled: [] });
    });

    it('сотрудник не выбирал — вид портала', () => {
        expect(
            resolveReportTableView(personal(), PORTAL_ICONS_GROUPS),
        ).toMatchObject({ headerMode: 'icons', groups: true });
    });

    it('личный выбор главнее портального — по каждому полю отдельно', () => {
        expect(
            resolveReportTableView(
                personal({ groups: false }),
                PORTAL_ICONS_GROUPS,
            ),
        ).toMatchObject({ headerMode: 'icons', groups: false });
        expect(
            resolveReportTableView(
                personal({ header: 'full' }),
                PORTAL_ICONS_GROUPS,
            ),
        ).toMatchObject({ headerMode: 'full', groups: true });
    });

    it('иконки и заливка — только личные', () => {
        const own = personal({
            icons: { 'ev:call_done': 'target' },
            filled: ['call:30'],
        });
        expect(resolveReportTableView(own, PORTAL_ICONS_GROUPS)).toMatchObject(
            { icons: { 'ev:call_done': 'target' }, filled: ['call:30'] },
        );
    });

    it('«есть свой вид» — выбрана шапка или группы, иконки не в счёт', () => {
        expect(hasPersonalTableView(personal())).toBe(false);
        expect(
            hasPersonalTableView(personal({ icons: { 'ev:x': 'call' } })),
        ).toBe(false);
        expect(hasPersonalTableView(personal({ groups: false }))).toBe(true);
        expect(hasPersonalTableView(personal({ header: 'short' }))).toBe(true);
    });
});

describe('selectReportTableView', () => {
    const state = (
        own: ReportTablePersonalSettings,
        portal: ReportTablePortalDefaults,
    ): RootState =>
        ({
            uiSettings: { reportTable: own },
            portalView: {
                view: {
                    tableGroups: portal.groups,
                    tableHeaderMode: portal.headerMode,
                },
            },
        }) as unknown as RootState;

    it('личное поверх портального; тот же объект, пока ничего не менялось', () => {
        const own = personal({ header: 'short' });
        const first = selectReportTableView(state(own, PORTAL_ICONS_GROUPS));
        expect(first).toMatchObject({ headerMode: 'short', groups: true });
        expect(selectReportTableView(state(own, PORTAL_ICONS_GROUPS))).toBe(
            first,
        );
    });
});
