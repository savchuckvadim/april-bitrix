import { DEFAULT_ALERT_LEVELS, type AlertLevels } from '@/modules/entities/composition';

/** Строгость предупреждений о составе по отделам: продажи и сервис (воронка сделки) */
export interface DepartmentAlertLevels {
    sales: AlertLevels;
    service: AlertLevels;
}

/** Пустое обязательное поле отчёта о поставке: назвать под кнопкой или закрыть кнопку */
export type SupplyReportRequiredMode = 'warn' | 'block';

/** Состав экрана «Отчёт о поставке» на портале (ключи реестра supply_report_*, значения — pbx-коды полей) */
export interface SupplyReportFieldsConfig {
    /** Поля компании в блоке «Клиент»; пусто — блока нет */
    companyFields: string[];
    /** Поля сделки и формы «Поставка», которых на экране нет */
    hiddenFields: string[];
    /** Обязательные поля; null — бэк настройки ещё не знает, звёздочки прежние */
    requiredFields: string[] | null;
    requiredMode: SupplyReportRequiredMode;
}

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
    /** Строгость предупреждений о наполнении и Legal Tech (ключи реестра alert_level_*) */
    alertLevels: DepartmentAlertLevels;
    /**
     * Облегчённая передача в отдел сервиса: после отчёта о поставке окно
     * передачи создаёт сервисную сделку без заявки RPA (ключ реестра
     * supply_light_handover_enabled)
     */
    lightHandoverEnabled: boolean;
    /** Поля отчёта о поставке: какие показывать, какие обязательны и насколько строго */
    supplyReport: SupplyReportFieldsConfig;
}

export const DEFAULT_KONSTRUCTOR_APP_CONFIG: KonstructorAppConfig = {
    zakupkiEnabled: false,
    invoicesEnabled: false,
    requisitesLookupEnabled: false,
    alertLevels: { sales: DEFAULT_ALERT_LEVELS, service: DEFAULT_ALERT_LEVELS },
    lightHandoverEnabled: false,
    supplyReport: { companyFields: [], hiddenFields: [], requiredFields: null, requiredMode: 'warn' },
};

export type AppSettingsStatus = 'idle' | 'loading' | 'ready' | 'error';
