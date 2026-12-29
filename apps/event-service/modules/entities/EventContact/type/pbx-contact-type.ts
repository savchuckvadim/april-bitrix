//PBX
import type { IBXMultiField } from "@workspace/bitrix";
import { BXContact } from "@workspace/bx";
import { PBXField, PBXFieldItem } from "@workspace/pbx";

// Bitrix userfield type discriminator (was PBX_FIELD_TYPE in legacy @packages/pbx).
export enum PBX_FIELD_TYPE {
    ENUM = "enumeration",
    SELECT = "select",
    USER = "employee",
    STRING = "string",
}


export interface PBXContactField extends PBXField {
    code: EV_CONTACT_ITEM_PROP;
}

export enum EV_CONTACT_ITEM_PROP {
    ork_is_lpr = "ork_is_lpr",
    contact_client_status = "contact_client_status",
    ork_is_most_user = "ork_is_most_user",
    op_client_status = "op_client_status",
    ork_contact_garant = "ork_contact_garant",
    ork_contact_concurent = "ork_contact_concurent",
    ork_needs = "ork_needs",
    ork_call_frequency = "ork_call_frequency",
    ork_chk_garant = "ork_chk_garant",
}


export enum EV_BASE_CONTACT_ITEM_PROP {
    ID = "ID",
    NAME = "NAME",
    LAST_NAME = "LAST_NAME",
    PHONE = "PHONE",
    EMAIL = "EMAIL",
    COMMENTS = "COMMENTS",
    POST = "POST",
    // TYPE_ID = "TYPE_ID",
    // SOURCE_ID = "SOURCE_ID",
}
export interface PBXItem {
    bitrixId: string;
    field: PBXField;
    items: PBXFieldItem[];
    current: PBXFieldItem | null | string | number;
}
export interface PBXContactFieldData extends PBXItem {
    field: PBXContactField;
}


/** Контакт из Битрикса: телефон и почта в нём — списки записей, а не строки. */
export interface BitrixContact extends Omit<BXContact, "PHONE" | "EMAIL"> {
    LAST_NAME?: string;
    COMMENTS?: string;
    PHONE?: IBXMultiField[];
    EMAIL?: IBXMultiField[];
}

export interface PBXContactStateItem extends BitrixContact {
    fields: PBXContactFieldData[];
}