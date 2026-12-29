import type { Portal } from '@workspace/pbx';
import { describe, expect, it } from 'vitest';
import type { BitrixContact } from '../../type/pbx-contact-type';
import { getPbxContactByContact } from '../pbx-contact-util';

const LPR_ITEM = { bitrixId: 3539, code: 'oil_no', name: 'Не решает' };
const LPR = {
    code: 'ork_is_lpr',
    bitrixId: 'ORK_IS_LPR',
    type: 'enumeration',
    items: [LPR_ITEM],
};
const NEEDS = {
    code: 'ork_needs',
    bitrixId: 'ORK_NEEDS',
    type: 'string',
    items: [],
};
const FOREIGN = { ...NEEDS, code: 'other_field', bitrixId: 'OTHER' };

const getPortal = (fields?: object[]) =>
    ({
        contact: fields && { bitrixfields: fields },
    }) as unknown as Portal;

const contact = {
    ID: '501',
    NAME: 'Анна',
    UF_CRM_ORK_IS_LPR: '3539',
    UF_CRM_ORK_NEEDS: null,
    UF_CRM_OTHER: 'лишнее',
} as unknown as BitrixContact;

describe('getPbxContactByContact', () => {
    it('на портале нет полей контакта — сам контакт остаётся', () => {
        expect(getPbxContactByContact(getPortal(), contact)).toEqual({
            ...contact,
            fields: [],
        });
    });

    it('берёт только наши поля и в нашем порядке', () => {
        const { fields } = getPbxContactByContact(
            getPortal([NEEDS, FOREIGN, LPR]),
            contact,
        );
        expect(fields.map(({ bitrixId }) => bitrixId)).toEqual([
            'UF_CRM_ORK_IS_LPR',
            'UF_CRM_ORK_NEEDS',
        ]);
    });

    it('у списка текущее значение — его вариант, у пустого поля — null', () => {
        const { fields } = getPbxContactByContact(
            getPortal([LPR, NEEDS]),
            contact,
        );
        expect(fields.map(({ current }) => current)).toEqual([LPR_ITEM, null]);
    });

    it('поле, которого Битрикс не вернул, пропускается', () => {
        const { fields } = getPbxContactByContact(getPortal([LPR]), {
            ID: '501',
        } as unknown as BitrixContact);
        expect(fields).toEqual([]);
    });
});
