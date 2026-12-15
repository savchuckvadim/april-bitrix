import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { REPORT_SETTINGS_TEXT } from '../../consts/report-settings.texts';
import { TABLE_VIEW_TEXT } from '../../consts/report-settings-table-view.texts';
import { ReportSettingsTableViewSection } from '../ReportSettingsTableViewSection';

/*
 * Раздел «Вид таблиц портала» (только суперпользователь): шапка и группы
 * колонок по умолчанию — словами, без кодов; выбран текущий вид формы.
 */

const noop = () => undefined;
const visibleText = (markup: string): string => markup.replace(/<[^>]*>/g, ' ');

describe('ReportSettingsTableViewSection', () => {
    it('название раздела, три вида шапки, выключатель групп и пояснение', () => {
        const markup = renderToStaticMarkup(
            createElement(ReportSettingsTableViewSection, {
                form: { tableGroups: true, tableHeaderMode: 'short' },
                onModeChange: noop,
                onGroupsChange: noop,
            }),
        );
        expect(markup).toContain(REPORT_SETTINGS_TEXT.sections.tableView.title);
        expect(markup).toContain('Полные названия');
        expect(markup).toContain('Короткие названия');
        expect(markup).toContain('Иконки');
        expect(markup).toContain(TABLE_VIEW_TEXT.groupsLabel);
        expect(markup).toContain('aria-checked="true"');
        expect(markup).toContain(TABLE_VIEW_TEXT.portal.note);
        for (const code of ['full', 'short', 'icons', 'tableGroups'])
            expect(visibleText(markup)).not.toContain(code);
    });
});
