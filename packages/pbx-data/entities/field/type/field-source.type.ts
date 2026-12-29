/**
 * Поле портала, как его отдаёт бэк. Описано здесь, чтобы пакет не зависел от
 * сгенерированного клиента какого-то одного сервера.
 */

/** Тип пользовательского поля Битрикс24. */
export const EUserFieldType = {
    crm: 'crm',
    crm_status: 'crm_status',
    employee: 'employee',
    money: 'money',
    string: 'string',
    integer: 'integer',
    double: 'double',
    datetime: 'datetime',
    date: 'date',
    boolean: 'boolean',
    address: 'address',
    url: 'url',
    file: 'file',
    enumeration: 'enumeration',
    iblock_section: 'iblock_section',
    iblock_element: 'iblock_element',
} as const;
export type EUserFieldType =
    (typeof EUserFieldType)[keyof typeof EUserFieldType];

/** Чьё это поле: имя модели в базе. */
export type PbxEntityTypePrisma =
    | 'App\\Models\\Smart'
    | 'App\\Models\\BtxCompany'
    | 'App\\Models\\BtxContact'
    | 'App\\Models\\Lead'
    | 'App\\Models\\BtxDeal'
    | 'App\\Models\\BtxRpa'
    | 'App\\Models\\BxRq'
    | 'App\\Models\\BitrixList'
    | 'App\\Models\\BtxUser';

export interface PbxFieldItemEntityDto {
    name: string;
    title: string;
    code: string;
    bitrixfield_id: string;
    bitrixId: string;
}

export interface PbxFieldEntityDto {
    name: string;
    title: string;
    code: string;
    type: EUserFieldType;
    isPlural: boolean;
    bitrixId: string;
    bitrixCamelId: string;
    entity_id: string;
    entity_type: PbxEntityTypePrisma;
    parent_type: string;
    items: PbxFieldItemEntityDto[];
}
