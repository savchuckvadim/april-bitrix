/**
 * Настройки конструктора, которые читает фрейм (ключи реестра
 * PORTAL_APP_SETTINGS_SCHEMA[konstructor], camelCase). Дефолты — как в
 * реестре бэка: пока портал ничего не задал, поведение прежнее.
 */
export interface KonstructorAppConfig {
    /** Блок «3 КП для торгов» на экране КП (легаси — только april-garant) */
    zakupkiEnabled: boolean;
    /** Вкладка «Счета»: журнал выданных счетов сделки (ключ реестра konstructor_invoices_enabled) */
    invoicesEnabled: boolean;
    /** Кнопки «Заполнить по ИНН» и «Найти по БИК» в окнах реквизитов (ключ реестра requisites_lookup_enabled) */
    requisitesLookupEnabled: boolean;
}

export const DEFAULT_KONSTRUCTOR_APP_CONFIG: KonstructorAppConfig = {
    zakupkiEnabled: false,
    invoicesEnabled: false,
    requisitesLookupEnabled: false,
};

export type AppSettingsStatus = 'idle' | 'loading' | 'ready' | 'error';
