import type { PBXField } from '@workspace/pbx';
import type { ServicePortal } from '@/modules/entities/April/Portal/type/service-portal';
import {
    EV_BASE_CONTACT_ITEM_PROP,
    EV_CONTACT_ITEM_PROP,
    PBX_FIELD_TYPE,
    PBXContactField,
    PBXContactFieldData,
    PBXContactStateItem,
    BitrixContact,
} from '../type/pbx-contact-type';

/** Порядок кодов — он же порядок полей в карточке контакта. */
const FIELD_CODES = Object.values(EV_CONTACT_ITEM_PROP);

const isContactField = (field: PBXField): field is PBXContactField =>
    FIELD_CODES.includes(field.code as EV_CONTACT_ITEM_PROP);

const getCurrentValue = (field: PBXContactField, value: unknown) =>
    field.type === PBX_FIELD_TYPE.ENUM
        ? field.items.find(item => String(item.bitrixId) === String(value))
        : (value as string | number | null);

const getPBXContactsSetupData = (
    portalFields: PBXField[],
    contact: BitrixContact,
): PBXContactFieldData[] => {
    const values = new Map(Object.entries(contact));

    return portalFields
        .filter(isContactField)
        .map(field => ({ field, bitrixId: `UF_CRM_${field.bitrixId}` }))
        .filter(({ bitrixId }) => values.has(bitrixId))
        .map(({ field, bitrixId }) => ({
            bitrixId,
            items: field.items,
            current: getCurrentValue(field, values.get(bitrixId)) || null,
            field,
        }))
        .sort(
            (a, b) =>
                FIELD_CODES.indexOf(a.field.code) -
                FIELD_CODES.indexOf(b.field.code),
        );
};

export const getContactsRequestSelect = (): string[] => [
    ...FIELD_CODES.map(code => `UF_CRM_${code.toUpperCase()}`),
    ...Object.values(EV_BASE_CONTACT_ITEM_PROP),
];

export const getPbxContactByContact = (
    portal: ServicePortal,
    contact: BitrixContact,
): PBXContactStateItem => ({
    ...contact,
    // Наших полей контакта на портале может не быть, а сам контакт нужен.
    fields: getPBXContactsSetupData(
        portal?.contact?.bitrixfields ?? [],
        contact,
    ),
});
