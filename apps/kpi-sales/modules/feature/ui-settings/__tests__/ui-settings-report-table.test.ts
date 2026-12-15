import { describe, expect, it } from 'vitest';
import { REPORT_TABLE_VIEW_DEFAULTS } from '@/modules/feature/report-table-view/consts/report-table-view.consts';
import {
    sanitizeReportTableView,
    withColumnFilled,
    withColumnIcon,
} from '../lib/ui-settings-report-table';
import type { UiSettingsBlob } from '../lib/ui-settings.types';
import {
    uiSettingsActions,
    uiSettingsReducer,
} from '../model/ui-settings-slice';

/*
 * Вид таблиц отчёта — личная настройка сотрудника в блобе UI-настроек:
 * по умолчанию выключено (полные названия, своих иконок и заливки нет),
 * протухшее и испорченное из блоба отбрасывается.
 */

const initial = () => uiSettingsReducer(undefined, { type: 'init' });

describe('sanitizeReportTableView', () => {
    it('не объект — по умолчанию', () => {
        expect(sanitizeReportTableView(undefined)).toEqual(
            REPORT_TABLE_VIEW_DEFAULTS,
        );
        expect(sanitizeReportTableView('icons')).toEqual(
            REPORT_TABLE_VIEW_DEFAULTS,
        );
        expect(sanitizeReportTableView([])).toEqual(REPORT_TABLE_VIEW_DEFAULTS);
    });

    it('чужой вид шапки, иконки и ключи отбрасываются, повторы заливки убраны', () => {
        expect(
            sanitizeReportTableView({
                headerMode: 'tiny',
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
            headerMode: 'full',
            icons: { 'ev:call_done': 'call', 'plan:a': 'target' },
            filled: ['ev:call_done', 'call:30'],
        });
    });

    it('своя иконка: ставится и снимается (снова по типу показателя)', () => {
        const withIcon = withColumnIcon(
            REPORT_TABLE_VIEW_DEFAULTS,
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
            REPORT_TABLE_VIEW_DEFAULTS,
            'ev:call_done',
            true,
        );
        expect(on.filled).toEqual(['ev:call_done']);
        expect(withColumnFilled(on, 'ev:call_done', false).filled).toEqual([]);
    });
});

describe('ui-settings slice — вид таблиц', () => {
    it('по умолчанию — как было', () => {
        expect(initial().reportTable).toEqual(REPORT_TABLE_VIEW_DEFAULTS);
    });

    it('выбор пользователя сохраняется в стейт', () => {
        let state = uiSettingsReducer(
            initial(),
            uiSettingsActions.setReportTableHeaderMode('icons'),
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
            headerMode: 'icons',
            icons: { 'ev:call_plan': 'call' },
            filled: ['ev:call_done'],
        });
    });

    it('гидратация чистит протухшее значение', () => {
        const state = uiSettingsReducer(
            initial(),
            uiSettingsActions.hydrateReportTableSettings({
                headerMode: 'short',
                filled: 'ev:call_done',
            }),
        );
        expect(state.reportTable).toEqual({
            headerMode: 'short',
            icons: {},
            filled: [],
        });
    });

    it('форма ключа в блобе', () => {
        const blob: UiSettingsBlob = {
            version: 1,
            updatedAt: '2026-12-15T10:00:00.000Z',
            reportTable: {
                headerMode: 'short',
                icons: {},
                filled: ['ev:call_done'],
            },
        };
        expect(blob.reportTable?.filled).toEqual(['ev:call_done']);
    });
});
