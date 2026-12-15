import { describe, expect, it } from 'vitest';
import { REPORT_SETTINGS_TEXT } from '../../consts/report-settings.texts';
import {
    REPORT_SETTINGS_DEFAULT_SECTION,
    REPORT_SETTINGS_PERSONAL_SECTION,
    REPORT_SETTINGS_SECTIONS,
    availableReportSettingsSections,
    initialReportSettingsSection,
    isPortalSettingsSection,
    isReportSettingsSection,
    reportSettingsNavItems,
} from '../report-settings-sections';

/*
 * Страница настроек разбита на разделы со списком слева. Раздел — экран
 * страницы: у каждого есть название, короткое пояснение для списка и описание
 * над содержимым.
 */

describe('разделы настроек', () => {
    it('при входе открыт первый раздел списка', () => {
        expect(REPORT_SETTINGS_DEFAULT_SECTION).toBe(REPORT_SETTINGS_SECTIONS[0]);
    });

    it('«Показатели» — третьим, после вкладок и бейджей; «Вид разбора звонка» — перед личным «Моя таблица»', () => {
        expect([...REPORT_SETTINGS_SECTIONS]).toEqual([
            'report',
            'calls',
            'indicators',
            'callView',
            'plans',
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
        expect(
            availableReportSettingsSections({ canEditPortal: true, canConfigurePlans: true }),
        ).toEqual([...REPORT_SETTINGS_SECTIONS]);
        // руководитель группы без права на планы — без «Планов»
        expect(
            availableReportSettingsSections({ canEditPortal: true, canConfigurePlans: false }),
        ).toEqual(['report', 'calls', 'indicators', 'callView', 'myTable']);
        // право на планы без настроек портала — «Планы» и «Моя таблица»
        expect(
            availableReportSettingsSections({ canEditPortal: false, canConfigurePlans: true }),
        ).toEqual(['plans', 'myTable']);
        expect(
            availableReportSettingsSections({ canEditPortal: false, canConfigurePlans: false }),
        ).toEqual(['myTable']);
    });

    it('раздел из адреса (кнопка «Планы» в шапке) — если доступен, иначе первый доступный', () => {
        const all = availableReportSettingsSections({
            canEditPortal: true,
            canConfigurePlans: true,
        });
        expect(initialReportSettingsSection('plans', all)).toBe('plans');
        expect(initialReportSettingsSection(null, all)).toBe('report');
        expect(initialReportSettingsSection('нет', all)).toBe('report');
        expect(initialReportSettingsSection('plans', ['myTable'])).toBe('myTable');
        // без права на планы ссылка из шапки открывает первый доступный раздел
        expect(
            initialReportSettingsSection(
                'plans',
                availableReportSettingsSections({ canEditPortal: true, canConfigurePlans: false }),
            ),
        ).toBe('report');
    });

    it('«Сохранить» — под разделами настроек портала, не под «Планами» и «Моей таблицей»', () => {
        expect(isPortalSettingsSection('indicators')).toBe(true);
        expect(isPortalSettingsSection('plans')).toBe(false);
        expect(isPortalSettingsSection('myTable')).toBe(false);
    });
});
