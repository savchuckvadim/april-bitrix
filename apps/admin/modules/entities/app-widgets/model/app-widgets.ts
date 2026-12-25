/**
 * Виджеты приложения April (бэк: `GET/PUT admin/widgets`). Формы описаны
 * руками по договору от 25.12 — ручки ещё нет в клиенте orval.
 */
export type AppWidgetCode =
    | 'event-sales'
    | 'konstructor'
    | 'report-sales'
    | 'event-service'
    | 'konstructor-service'
    | 'report-service';

export type AppWidgetProduct = 'sales' | 'service';

/** Откуда значение: задано в админке, в окружении сервера или в коде. */
export type WidgetValueSource = 'admin' | 'env' | 'default';

export interface WidgetValue<T> {
    /** Действует сейчас. */
    value: T;
    /** Станет действовать, если убрать значение из админки. */
    defaultValue: T;
    source: WidgetValueSource;
}

export interface AppWidget {
    code: AppWidgetCode;
    product: AppWidgetProduct;
    description: string | null;
    title: WidgetValue<string>;
    frontUrl: WidgetValue<string>;
    /** Коды мест; порядок ничего не значит. */
    places: WidgetValue<string[]>;
    recommendedPlaces: string[];
    /** Последняя правка любого из полей (ISO); не правили — `null`. */
    updatedAt: string | null;
    updatedBy: string | null;
}

export type WidgetPlaceSection =
    | 'crm-card'
    | 'crm-list'
    | 'crm-other'
    | 'tasks'
    | 'chats'
    | 'telephony'
    | 'profile'
    | 'groups'
    | 'other';

/** Место Битрикс24, где может стоять виджет. */
export interface WidgetPlace {
    code: string;
    name: string;
    section: WidgetPlaceSection;
    /** Право, которого у приложения April нет; `null` — всё есть. */
    missingScope: string | null;
}

export interface WidgetPlaceSectionTitle {
    code: WidgetPlaceSection;
    title: string;
}

export interface WidgetCatalog {
    widgets: AppWidget[];
    /** Разделы справочника мест в порядке показа. */
    placeSections: WidgetPlaceSectionTitle[];
    places: WidgetPlace[];
}

/**
 * Тело `PUT admin/widgets/:code`: поля нет — не трогаем, `null` — вернуть
 * значение по умолчанию.
 */
export interface UpdateWidgetPayload {
    title?: string | null;
    frontUrl?: string | null;
    places?: string[] | null;
}
