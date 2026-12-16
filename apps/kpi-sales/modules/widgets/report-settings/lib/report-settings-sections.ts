import type { SectionNavItem } from '@workspace/april-ui';
import { REPORT_SETTINGS_TEXT } from '../consts/report-settings.texts';

/**
 * Разделы страницы настроек — в порядке показа в списке слева. Раздел — экран
 * страницы, а не адрес: форма одна на все разделы, «Сохранить» сохраняет всё.
 * Новый раздел добавляется сюда и в тексты (`REPORT_SETTINGS_TEXT.sections`).
 */
export const REPORT_SETTINGS_SECTIONS = [
    'report',
    'calls',
    'indicators',
    'callView',
    'plans',
    'tableView',
    'myTable',
] as const;
export type ReportSettingsSection = (typeof REPORT_SETTINGS_SECTIONS)[number];

/** Разделы настроек портала: правятся формой и сохраняются «Сохранить». */
export const REPORT_SETTINGS_PORTAL_SECTIONS = [
    'report',
    'calls',
    'indicators',
    'callView',
    'tableView',
] as const satisfies readonly ReportSettingsSection[];

/** Раздел, открытый при входе на страницу. */
export const REPORT_SETTINGS_DEFAULT_SECTION: ReportSettingsSection =
    REPORT_SETTINGS_SECTIONS[0];

/**
 * Раздел «Планы»: плановые показатели сотрудников — только с правом
 * настройки планов (PLANS_CONFIGURE); сохраняется своей кнопкой.
 */
export const REPORT_SETTINGS_PLANS_SECTION: ReportSettingsSection = 'plans';

/**
 * Личный раздел: виден всем сотрудникам (и тем, кто не меняет настройки
 * портала), сохраняется сразу, без «Сохранить».
 */
export const REPORT_SETTINGS_PERSONAL_SECTION: ReportSettingsSection =
    'myTable';

/**
 * Вид таблиц портала по умолчанию: раздел только для суперпользователя
 * (остальным в списке его нет, сервер им откажет).
 */
export const REPORT_SETTINGS_SUPERUSER_SECTION: ReportSettingsSection =
    'tableView';

export const isReportSettingsSection = (
    value: string,
): value is ReportSettingsSection =>
    (REPORT_SETTINGS_SECTIONS as readonly string[]).includes(value);

/** Раздел настроек портала (под ним — строка «Сохранить»). */
export const isPortalSettingsSection = (
    section: ReportSettingsSection,
): boolean =>
    (REPORT_SETTINGS_PORTAL_SECTIONS as readonly string[]).includes(section);

/** Кто что может на странице настроек. */
export interface ReportSettingsAccess {
    /** Менять настройки портала (руководитель группы и выше). */
    canEditPortal: boolean;
    /**
     * Настраивать планы — PLANS_CONFIGURE (руководители ОП/ЦУП и
     * суперпользователь), как кнопка «Планы» в шапке отчёта; бэк
     * проверяет то же.
     */
    canConfigurePlans: boolean;
    /** Менять вид таблиц портала по умолчанию — только суперпользователь. */
    canEditTableView: boolean;
}

/**
 * Доступные разделы: настройки портала — тем, кто их меняет; «Планы» —
 * только с правом настройки планов; «Вид таблиц портала» — только
 * суперпользователю; «Моя таблица» — всем.
 */
export const availableReportSettingsSections = ({
    canEditPortal,
    canConfigurePlans,
    canEditTableView,
}: ReportSettingsAccess): ReportSettingsSection[] =>
    REPORT_SETTINGS_SECTIONS.filter(section => {
        if (section === REPORT_SETTINGS_PLANS_SECTION) return canConfigurePlans;
        if (section === REPORT_SETTINGS_SUPERUSER_SECTION) {
            return canEditPortal && canEditTableView;
        }
        if (section === REPORT_SETTINGS_PERSONAL_SECTION) return true;
        return canEditPortal;
    });

/** Раздел при входе: из адреса (`section=plans`), если доступен, иначе первый доступный. */
export const initialReportSettingsSection = (
    requested: string | null,
    available: readonly ReportSettingsSection[],
): ReportSettingsSection => {
    const fromAddress = available.find(section => section === requested);
    return fromAddress ?? available[0] ?? REPORT_SETTINGS_PERSONAL_SECTION;
};

/** Пункты списка разделов: название и короткое пояснение под ним. */
export const reportSettingsNavItems = (
    sections: readonly ReportSettingsSection[] = REPORT_SETTINGS_SECTIONS,
): SectionNavItem[] =>
    sections.map(section => ({
        code: section,
        label: REPORT_SETTINGS_TEXT.sections[section].title,
        description: REPORT_SETTINGS_TEXT.sections[section].nav,
    }));
