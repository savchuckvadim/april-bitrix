import { findFieldItemByBitrixId, findPortalField, readFieldValue } from '@workspace/pbx';
import { RQ_TYPE } from '@/modules/entities/bx-rq/model/types';
import type { PBXField } from '@/modules/entities/portal';

/** pbx-код поля «Тип Клиента»: оно есть у лида, компании и сделки. */
export const CLIENT_TYPE_FIELD_CODE = 'op_client_type';

/**
 * Код значения `op_client_type` → тип реквизита. Коды значений стабильны на
 * всех порталах (bitrixId у каждого свой): state=Бюджетники,
 * commerc=Коммерческие, ip=ИП, fiz=Физ лицо, layer=Адвокаты (как физлицо,
 * пока у адвокатов нет своего пресета).
 */
const ITEM_CODE_TO_RQ_TYPE: Record<string, RQ_TYPE> = {
    state: RQ_TYPE.BUDGET,
    commerc: RQ_TYPE.ORGANIZATION,
    ip: RQ_TYPE.IP,
    fiz: RQ_TYPE.FIZ,
    layer: RQ_TYPE.FIZ,
};

/**
 * Тип реквизита → код значения `op_client_type`: для записи типа клиента,
 * определённого по реквизитам. Физлицо пишется кодом `fiz`; адвокатов
 * (`layer`) выбирают вручную.
 */
const RQ_TYPE_TO_ITEM_CODE: Record<RQ_TYPE, string> = {
    [RQ_TYPE.ORGANIZATION]: 'commerc',
    [RQ_TYPE.BUDGET]: 'state',
    [RQ_TYPE.IP]: 'ip',
    [RQ_TYPE.FIZ]: 'fiz',
};

/** Код значения `op_client_type` для типа реквизита. */
export const getClientTypeItemCode = (type: RQ_TYPE): string => RQ_TYPE_TO_ITEM_CODE[type];

/** Тип реквизита по коду значения `op_client_type`; код без пресета — null. */
export const getRqTypeByClientTypeCode = (code: string): RQ_TYPE | null =>
    ITEM_CODE_TO_RQ_TYPE[code] ?? null;

type PortalFields = PBXField[] | null | undefined;
/** Сделка или компания Bitrix: интерфейсы без индексной сигнатуры тоже подходят. */
type Entity = object | null | undefined;

/** Выбранный пункт поля «Тип клиента»: стабильный код и подпись на портале. */
export interface ClientTypeItem {
    code: string;
    name: string;
}

/**
 * Пункт enumeration-поля «Тип клиента» сущности: значение в сущности —
 * bitrixId пункта этого портала, пункт даёт стабильный код. Не выбран — null.
 */
export const readClientTypeItem = (fields: PortalFields, entity: Entity): ClientTypeItem | null => {
    const field = findPortalField(fields, CLIENT_TYPE_FIELD_CODE);
    const selected = readFieldValue(
        fields,
        entity as Record<string, unknown> | null | undefined,
        CLIENT_TYPE_FIELD_CODE,
    );
    if (!field || selected === undefined || selected === null || selected === '') return null;
    const item = findFieldItemByBitrixId(field, String(selected));
    return item ? { code: item.code, name: item.name } : null;
};

/** Тип клиента (тип реквизита) из enumeration-поля сущности. */
export const readClientType = (fields: PortalFields, entity: Entity): RQ_TYPE | null => {
    const item = readClientTypeItem(fields, entity);
    return item ? (ITEM_CODE_TO_RQ_TYPE[item.code] ?? null) : null;
};

/** Тип клиента из сделки (поля сделки портала + сделка Bitrix). */
export const getDealClientType = (
    portalDeal: { bitrixfields?: PBXField[] | null } | undefined,
    deal: Entity,
): RQ_TYPE | null => readClientType(portalDeal?.bitrixfields, deal);

/** Тип клиента из компании (поля компании портала + компания Bitrix). */
export const getCompanyClientType = (
    portalCompany: { bitrixfields?: PBXField[] | null } | undefined,
    company: Entity,
): RQ_TYPE | null => readClientType(portalCompany?.bitrixfields, company);

export type ClientTypeSource = 'company' | 'deal';

export interface ResolvedClientType {
    /** Тип клиента, если задан хоть где-то. */
    type: RQ_TYPE | null;
    source: ClientTypeSource | null;
}

export interface ClientTypeInput {
    portalCompany: { bitrixfields?: PBXField[] | null } | undefined;
    company: Entity;
    portalDeal: { bitrixfields?: PBXField[] | null } | undefined;
    deal: Entity;
}

/**
 * Откуда брать тип клиента: компания (её правит шапка, так делал легаси),
 * затем сделка. Нигде не задан — null, потребители подставляют организацию.
 */
export const resolveClientType = (input: ClientTypeInput): ResolvedClientType => {
    const fromCompany = getCompanyClientType(input.portalCompany, input.company);
    if (fromCompany) return { type: fromCompany, source: 'company' };
    const fromDeal = getDealClientType(input.portalDeal, input.deal);
    if (fromDeal) return { type: fromDeal, source: 'deal' };
    return { type: null, source: null };
};

/** Тип клиента для реквизитов и документов: не задан — организация. */
export const DEFAULT_CLIENT_TYPE = RQ_TYPE.ORGANIZATION;
