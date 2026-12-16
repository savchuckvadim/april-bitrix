import { describe, expect, it } from 'vitest';
import { REPORT_TABLE_PERSONAL_DEFAULTS } from '@/modules/feature/report-table-view/consts/report-table-view.consts';
import {
    sanitizeReportTableView,
    withColumnFilled,
    withColumnIcon,
    withPortalTableView,
} from '../lib/ui-settings-report-table';
import type { UiSettingsBlob } from '../lib/ui-settings.types';
import {
    uiSettingsActions,
    uiSettingsReducer,
} from '../model/ui-settings-slice';

/*
 * Вид таблиц отчёта — личная настройка сотрудника в блобе UI-настроек:
 * пока ничего не выбрано — шапка и группы «как у портала» (null), своих
 * иконок и заливки нет; протухшее и испорченное из блоба отбрасывается.
 */

const initial = () => uiSettingsReducer(undefined, { type: 'init' });

describe('sanitizeReportTableView', () => {
    it('не объект — по умолчанию (как у портала)', () => {
        expect(sanitizeReportTableView(undefined)).toEqual(
            REPORT_TABLE_PERSONAL_DEFAULTS,
        );
        expect(sanitizeReportTableView('icons')).toEqual(
            REPORT_TABLE_PERSONAL_DEFAULTS,
        );
        expect(sanitizeReportTableView([])).toEqual(
            REPORT_TABLE_PERSONAL_DEFAULTS,
        );
    });

    it('чужой вид шапки, группы, иконки и ключи отбрасываются, повторы заливки убраны', () => {
        expect(
            sanitizeReportTableView({
                header: 'tiny',
                groups: 'да',
                icons: {
                    'ev:call_done': 'call',
                    'ev:x': 'rocket',
                    мусор: 'call',
                    'plan:a': 'target',
                },
                filled: [
                    'ev:call_done',
                    'ev:call_done',
                    5,
                    'нет:ключа',
                    'call:30',
                ],
            }),
        ).toEqual({
            header: null,
            groups: null,
            icons: { 'ev:call_done': 'call', 'plan:a': 'target' },
            filled: ['ev:call_done', 'call:30'],
        });
    });

    it('свой выбор читается: шапка и группы, в том числе «выкл» и «полные»', () => {
        expect(
            sanitizeReportTableView({ header: 'full', groups: false }),
        ).toMatchObject({ header: 'full', groups: false });
        expect(
            sanitizeReportTableView({ header: null, groups: true }),
        ).toMatchObject({ header: null, groups: true });
    });

    it('прежний блоб (headerMode): «полные» писались и без выбора — как у портала; короткие и иконки — выбор', () => {
        expect(sanitizeReportTableView({ headerMode: 'full' }).header).toBe(
            null,
        );
        expect(sanitizeReportTableView({ headerMode: 'icons' }).header).toBe(
            'icons',
        );
        expect(sanitizeReportTableView({ headerMode: 'short' }).header).toBe(
            'short',
        );
        // новый ключ главнее прежнего
        expect(
            sanitizeReportTableView({ header: null, headerMode: 'icons' })
                .header,
        ).toBe(null);
    });

    it('своя иконка: ставится и снимается (снова по типу показателя)', () => {
        const withIcon = withColumnIcon(
            REPORT_TABLE_PERSONAL_DEFAULTS,
            'ev:call_done',
            'target',
        );
        expect(withIcon.icons).toEqual({ 'ev:call_done': 'target' });
        expect(withColumnIcon(withIcon, 'ev:call_done', null).icons).toEqual(
            {},
        );
    });

    it('заливка: отметить и снять', () => {
        const on = withColumnFilled(
            REPORT_TABLE_PERSONAL_DEFAULTS,
            'ev:call_done',
            true,
        );
        expect(on.filled).toEqual(['ev:call_done']);
        expect(withColumnFilled(on, 'ev:call_done', false).filled).toEqual([]);
    });

    it('«как у портала»: шапка и группы сброшены, иконки и заливка остались', () => {
        expect(
            withPortalTableView({
                header: 'icons',
                groups: true,
                icons: { 'ev:call_done': 'call' },
                filled: ['call:30'],
            }),
        ).toEqual({
            header: null,
            groups: null,
            icons: { 'ev:call_done': 'call' },
            filled: ['call:30'],
        });
    });
});

describe('ui-settings slice — вид таблиц', () => {
    it('по умолчанию — как у портала', () => {
        expect(initial().reportTable).toEqual(REPORT_TABLE_PERSONAL_DEFAULTS);
    });

    it('выбор пользователя сохраняется в стейт', () => {
        let state = uiSettingsReducer(
            initial(),
            uiSettingsActions.setReportTableHeaderMode('icons'),
        );
        state = uiSettingsReducer(
            state,
            uiSettingsActions.setReportTableGroups(false),
        );
        state = uiSettingsReducer(
            state,
            uiSettingsActions.setReportColumnIcon({
                key: 'ev:call_plan',
                icon: 'call',
            }),
        );
        state = uiSettingsReducer(
            state,
            uiSettingsActions.setReportColumnFilled({
                key: 'ev:call_done',
                filled: true,
            }),
        );
        expect(state.reportTable).toEqual({
            header: 'icons',
            groups: false,
            icons: { 'ev:call_plan': 'call' },
            filled: ['ev:call_done'],
        });
        state = uiSettingsReducer(
            state,
            uiSettingsActions.resetReportTableToPortal(),
        );
        expect(state.reportTable).toMatchObject({ header: null, groups: null });
    });

    it('гидратация чистит протухшее значение', () => {
        const state = uiSettingsReducer(
            initial(),
            uiSettingsActions.hydrateReportTableSettings({
                header: 'short',
                filled: 'ev:call_done',
            }),
        );
        expect(state.reportTable).toEqual({
            header: 'short',
            groups: null,
            icons: {},
            filled: [],
        });
    });

    it('форма ключа в блобе', () => {
        const blob: UiSettingsBlob = {
            version: 1,
            updatedAt: '2026-12-15T10:00:00.000Z',
            reportTable: {
                header: null,
                groups: true,
                icons: {},
                filled: ['ev:call_done'],
            },
        };
        expect(JSON.parse(JSON.stringify(blob)).reportTable).toEqual({
            header: null,
            groups: true,
            icons: {},
            filled: ['ev:call_done'],
        });
    });
});
