import { describe, expect, it } from 'vitest';
import { defaultPortalViewSettings } from '@/modules/feature/portal-view/consts/portal-view.consts';
import {
    buildSaveBody,
    formFromView,
    isFormDirty,
} from '../report-settings-form';
import {
    setTableGroups,
    setTableHeaderMode,
    tableViewChanges,
    tableViewSummary,
} from '../report-settings-table-view';

/*
 * «Вид таблиц портала» в форме настроек: в сохранение уходят только
 * изменённые поля (сервер пускает их только от суперпользователя, поэтому
 * без правки руководитель сохраняет остальное как раньше).
 */

const CATALOG = { badges: [], indicators: [] };

describe('вид таблиц портала в форме', () => {
    it('форма — из настроек портала; без правки сохранять нечего', () => {
        const view = defaultPortalViewSettings();
        const form = formFromView(view);
        expect(form.tableGroups).toBe(false);
        expect(form.tableHeaderMode).toBe('full');
        expect(tableViewChanges(view, form)).toEqual({});
        expect(isFormDirty(view, form, CATALOG)).toBe(false);
    });

    it('правка групп и шапки — в теле сохранения только они', () => {
        const view = defaultPortalViewSettings();
        const form = setTableHeaderMode(
            setTableGroups(formFromView(view), true),
            'short',
        );
        expect(buildSaveBody(view, form, CATALOG)).toEqual({
            tableGroups: true,
            tableHeaderMode: 'short',
        });
        const back = setTableGroups(form, false);
        expect(buildSaveBody(view, back, CATALOG)).toEqual({
            tableHeaderMode: 'short',
        });
    });

    it('вид словами — по-русски, без кодов', () => {
        expect(tableViewSummary({ headerMode: 'full', groups: false })).toBe(
            'Полные названия, без групп колонок',
        );
        expect(tableViewSummary({ headerMode: 'icons', groups: true })).toBe(
            'Иконки, с группами колонок',
        );
    });
});
