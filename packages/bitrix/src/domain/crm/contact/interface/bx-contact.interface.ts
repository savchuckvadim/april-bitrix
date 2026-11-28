/**
 * Запись мультиполя контакта (`crm_multifield`): телефон, почта.
 *
 * Читается с `ID` записи и `VALUE_TYPE` (WORK, MOBILE…). Запись без `ID`
 * добавляется как новая; чтобы изменить существующую, передаётся её `ID`.
 * Удаление — `ID` и пустой `VALUE`. Описание —
 * https://apidocs.bitrix24.ru/api-reference/crm/auxiliary/multifield/index.html
 */
export interface IBXMultiField {
    /** Идентификатор записи; у новой записи его нет. */
    ID?: number | string;
    VALUE: string;
    /** Подтип значения: WORK, MOBILE, HOME… */
    VALUE_TYPE?: string;
    /** Тип поля: PHONE, EMAIL. Приходит при чтении. */
    TYPE_ID?: string;
}

export interface IBXContact {
    ID?: number | string;
    ASSIGNED_BY_ID?: string | number;
    COMPANY_ID?: string | number;
    /** Все компании контакта (мульти-привязка). */
    COMPANY_IDS?: Array<string | number>;
    NAME?: string;
    LAST_NAME?: string;
    SECOND_NAME?: string;
    PHONE?: IBXMultiField[];
    EMAIL?: IBXMultiField[];
    POST?: string;
    COMMENTS?: string;
    /** Доступен ли контакт всем (Y/N). */
    OPENED?: string;

    TYPE_ID?: string;
    SOURCE_ID?: string;
    SOURCE_DESCRIPTION?: string;
    BIRTHDATE?: string;

    ADDRESS?: string;
    ADDRESS_2?: string;
    ADDRESS_CITY?: string;
    ADDRESS_POSTAL_CODE?: string;
    ADDRESS_REGION?: string;
    ADDRESS_PROVINCE?: string;
    ADDRESS_COUNTRY?: string;
    UTM_SOURCE?: string;
    UTM_MEDIUM?: string;
    UTM_CAMPAIGN?: string;
    UTM_CONTENT?: string;
    UTM_TERM?: string;

    /**
     * Пользовательские поля (`UF_CRM_<bitrixId>`). Имя берётся из слепка
     * портала, поэтому статически не известно; значение зависит от типа поля
     * (enumeration — id значения строкой, строка — строка).
     */
    [userField: `UF_${string}`]: unknown;
}

/**
 * Фильтр `crm.contact.list`: `ID` принимает массив (выборка IN), ключи
 * с префиксом операции (`>ID`, `@ID`, `%NAME`…) и пользовательские поля.
 */
export type IBXContactFilter = Omit<Partial<IBXContact>, 'ID'> & {
    ID?: number | string | Array<number | string>;
    [filterKey: string]: unknown;
};
