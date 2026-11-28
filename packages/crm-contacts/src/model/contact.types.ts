/**
 * Доменная модель контактов CRM для экранов приложений.
 *
 * Пакет ничего не знает ни о сторе, ни о запросах: сырые строки Битрикса
 * превращаются в `CrmContact` чистыми функциями, а наружу уходят патчи
 * (`ContactWriteFields`), которые вызывающий отправляет сам.
 */

/** Откуда контакт: из сделки, из компании или из обоих мест. */
export type ContactOrigin = 'deal' | 'company' | 'both';

/** Запись мультиполя (телефон, почта). */
export interface ContactMultiValue {
    /** ID записи в Битриксе; у новой записи null. */
    id: string | null;
    value: string;
    /** Подтип значения (WORK, MOBILE…); пусто — подтип выберет Битрикс. */
    type: string;
}

/** Контакт в виде, удобном экрану. */
export interface CrmContact {
    id: number;
    lastName: string;
    name: string;
    secondName: string;
    post: string;
    comments: string;
    phones: ContactMultiValue[];
    emails: ContactMultiValue[];
    /** Признаки: код признака → код выбранного значения; пусто — не задано. */
    traits: Record<string, string>;
    origin: ContactOrigin;
}

/** Значение признака, которое можно выбрать. */
export interface ContactTraitOption {
    code: string;
    name: string;
    title: string;
    /** ID значения в Битриксе: именно он пишется в поле контакта. */
    bitrixId: number | string;
}

/** Куда «хорошо» по шкале признака. */
export type ScaleDirection = 'up' | 'down' | 'neutral';

/** Признак контакта (pbx-поле портала) и его значения. */
export interface ContactTraitField {
    code: string;
    /** Ключ поля контакта в Битриксе (`UF_CRM_…`), собран по слепку портала. */
    key: string;
    name: string;
    title: string;
    type: string;
    options: ContactTraitOption[];
}

/** Поле формы контакта: то, что редактируется, без служебных данных. */
export interface ContactDraft {
    lastName: string;
    name: string;
    secondName: string;
    post: string;
    comments: string;
    phones: ContactMultiValue[];
    emails: ContactMultiValue[];
    traits: Record<string, string>;
}

/** Изменение части контакта: только то, что поменялось. */
export type ContactDraftPatch = Partial<ContactDraft>;

/** Ошибки формы: текст под полем или null. */
export interface ContactFormErrors {
    name: string | null;
    phones: string | null;
    emails: string | null;
}

/** Мультиполе в форме записи Битрикса. */
export interface ContactMultiFieldWrite {
    ID?: string;
    VALUE: string;
    VALUE_TYPE?: string;
}

/**
 * Поля для `crm.contact.add` и `crm.contact.update`. Ключи признаков —
 * `UF_CRM_…` из слепка портала.
 */
export interface ContactWriteFields {
    NAME?: string;
    LAST_NAME?: string;
    SECOND_NAME?: string;
    POST?: string;
    COMMENTS?: string;
    PHONE?: ContactMultiFieldWrite[];
    EMAIL?: ContactMultiFieldWrite[];
    COMPANY_ID?: number;
    ASSIGNED_BY_ID?: number;
    [traitKey: `UF_${string}`]: string | number;
}

/** Заполненность списка контактов. */
export interface ContactsFillStats {
    total: number;
    /** Только в сделке. */
    onlyDeal: number;
    /** Только в компании. */
    onlyCompany: number;
    /** И в сделке, и в компании. */
    both: number;
    /** Всего в сделке (только сделка плюс оба). */
    inDeal: number;
    /** Всего в компании (только компания плюс оба). */
    inCompany: number;
    withoutPhone: number;
    withoutPost: number;
}
