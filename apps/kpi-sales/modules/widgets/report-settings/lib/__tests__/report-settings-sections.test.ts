import { describe, expect, it } from 'vitest';
import { REPORT_SETTINGS_TEXT } from '../../consts/report-settings.texts';
import {
    REPORT_SETTINGS_DEFAULT_SECTION,
    REPORT_SETTINGS_PERSONAL_SECTION,
    REPORT_SETTINGS_SECTIONS,
    REPORT_SETTINGS_SUPERUSER_SECTION,
    availableReportSettingsSections,
    initialReportSettingsSection,
    isPortalSettingsSection,
    isReportSettingsSection,
    reportSettingsNavItems,
    type ReportSettingsAccess,
} from '../report-settings-sections';

/*
 * Страница настроек разбита на разделы со списком слева. Раздел — экран
 * страницы: у каждого есть название, короткое пояснение для списка и описание
 * над содержимым.
 */

const access = (
    canEditPortal: boolean,
    canConfigurePlans: boolean,
    canEditTableView = false,
): ReportSettingsAccess => ({ canEditPortal, canConfigurePlans, canEditTableView });

describe('разделы настроек', () => {
    it('при входе открыт первый раздел списка', () => {
        expect(REPORT_SETTINGS_DEFAULT_SECTION).toBe(REPORT_SETTINGS_SECTIONS[0]);
    });

    it('«Показатели» — третьим, после вкладок и бейджей; «Вид разбора звонка», «Планы» и «Вид таблиц портала» — перед личным «Моя таблица»', () => {
        expect([...REPORT_SETTINGS_SECTIONS]).toEqual([
            'report',
            'calls',
            'indicators',
            'callView',
            'plans',
            'tableView',
            'myTable',
        ]);
    });

    it('личный раздел — «Моя таблица», не первый (руководителя встречают разделы портала)', () => {
        expect(REPORT_SETTINGS_PERSONAL_SECTION).toBe('myTable');
        expect(REPORT_SETTINGS_DEFAULT_SECTION).not.toBe(REPORT_SETTINGS_PERSONAL_SECTION);
    });

    it('разделы не повторяются', () => {
        expect(new Set(REPORT_SETTINGS_SECTIONS).size).toBe(
            REPORT_SETTINGS_SECTIONS.length,
        );
    });

    it.each(REPORT_SETTINGS_SECTIONS)(
        'у раздела «%s» есть название, пояснение и описание',
        section => {
            const text = REPORT_SETTINGS_TEXT.sections[section];
            expect(text.title.trim()).not.toBe('');
            expect(text.nav.trim()).not.toBe('');
            expect(text.description.trim()).not.toBe('');
        },
    );
});

describe('reportSettingsNavItems — пункты списка разделов', () => {
    it('идут в порядке разделов, с названием и пояснением', () => {
        expect(reportSettingsNavItems()).toEqual(
            REPORT_SETTINGS_SECTIONS.map(section => ({
                code: section,
                label: REPORT_SETTINGS_TEXT.sections[section].title,
                description: REPORT_SETTINGS_TEXT.sections[section].nav,
            })),
        );
    });

    it('только переданные разделы', () => {
        expect(
            reportSettingsNavItems(['plans', 'myTable']).map(item => item.code),
        ).toEqual(['plans', 'myTable']);
    });

    it('названия разделов разные — по ним ориентируются в списке', () => {
        const labels = reportSettingsNavItems().map(item => item.label);
        expect(new Set(labels).size).toBe(labels.length);
    });
});

describe('isReportSettingsSection — код раздела из списка', () => {
    it.each(REPORT_SETTINGS_SECTIONS)('«%s» — раздел', section => {
        expect(isReportSettingsSection(section)).toBe(true);
    });

    it.each(['', 'badges', 'REPORT', 'report '])('«%s» — не раздел', value => {
        expect(isReportSettingsSection(value)).toBe(false);
    });
});

describe('доступные разделы и раздел при входе', () => {
    it('«Планы» — только с правом настройки планов (PLANS_CONFIGURE), как на проде', () => {
        expect(availableReportSettingsSections(access(true, true))).toEqual([
            'report',
            'calls',
            'indicators',
            'callView',
            'plans',
            'myTable',
        ]);
        // руководитель группы без права на планы — без «Планов»
        expect(availableReportSettingsSections(access(true, false))).toEqual([
            'report',
            'calls',
            'indicators',
            'callView',
            'myTable',
        ]);
        // право на планы без настроек портала — «Планы» и «Моя таблица»
        expect(availableReportSettingsSections(access(false, true))).toEqual([
            'plans',
            'myTable',
        ]);
        expect(availableReportSettingsSections(access(false, false))).toEqual([
            'myTable',
        ]);
    });

    it('«Вид таблиц портала» — только суперпользователю', () => {
        expect(REPORT_SETTINGS_SUPERUSER_SECTION).toBe('tableView');
        expect(availableReportSettingsSections(access(true, true, true))).toEqual([
            ...REPORT_SETTINGS_SECTIONS,
        ]);
        expect(
            availableReportSettingsSections(access(true, true, false)),
        ).not.toContain(REPORT_SETTINGS_SUPERUSER_SECTION);
        // без права на настройки портала раздела нет и при флаге
        expect(
            availableReportSettingsSections(access(false, false, true)),
        ).toEqual(['myTable']);
    });

    it('раздел из адреса (кнопка «Планы» в шапке) — если доступен, иначе первый доступный', () => {
        const all = availableReportSettingsSections(access(true, true));
        expect(initialReportSettingsSection('plans', all)).toBe('plans');
        expect(initialReportSettingsSection(null, all)).toBe('report');
        expect(initialReportSettingsSection('нет', all)).toBe('report');
        expect(initialReportSettingsSection('plans', ['myTable'])).toBe('myTable');
        // без права на планы ссылка из шапки открывает первый доступный раздел
        expect(
            initialReportSettingsSection(
                'plans',
                availableReportSettingsSections(access(true, false)),
            ),
        ).toBe('report');
    });

    it('«Сохранить» — под разделами настроек портала (и «Видом таблиц портала»), не под «Планами» и «Моей таблицей»', () => {
        expect(isPortalSettingsSection('indicators')).toBe(true);
        expect(isPortalSettingsSection('tableView')).toBe(true);
        expect(isPortalSettingsSection('plans')).toBe(false);
        expect(isPortalSettingsSection('myTable')).toBe(false);
    });
});
