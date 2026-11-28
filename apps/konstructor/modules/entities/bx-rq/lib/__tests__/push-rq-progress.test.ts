import { describe, expect, it } from 'vitest';
import {
    BX_ADDRESS_TYPE,
    CONTRACT_RQ_GROUP,
    RQ_TYPE,
    type AddressRqItem,
    type RqItem,
    type RqRecord,
} from '../../model/types';
import { pushRqProgress, validatePushRq } from '../field-items-util';

const field = (code: string, value: string, group = CONTRACT_RQ_GROUP.ADDRESS): RqItem => ({
    type: 'string',
    name: code,
    value,
    code,
    isRequired: false,
    includes: [RQ_TYPE.ORGANIZATION, RQ_TYPE.IP, RQ_TYPE.FIZ],
    group,
    isActive: true,
    isDisable: false,
    order: 1,
});

const address = (type_id: BX_ADDRESS_TYPE, city: string): AddressRqItem => ({
    anchor_id: 1,
    type_id,
    name_type: '',
    fields: [
        field('address_country', 'Россия'),
        field('address_city', city),
        field('address_1', 'ул. Ленина, 1'),
        // индекс документам не нужен и в подсчёт не входит
        field('address_postal_code', ''),
    ],
});

const record = (over: Partial<RqRecord> = {}): RqRecord => ({
    bx_id: 1,
    preset_id: 6,
    type: RQ_TYPE.FIZ,
    fields: [],
    address: { items: [], current: null },
    bank: { items: [], current: null, fields: [] },
    ...over,
});

describe('заполненность реквизита для документа', () => {
    it('считает основные поля, адреса и банк; индекс адреса не входит', () => {
        const rq = record({
            fields: [field('inn', '7701', CONTRACT_RQ_GROUP.RQ), field('fullname', '', CONTRACT_RQ_GROUP.RQ)],
            address: {
                items: [address(BX_ADDRESS_TYPE.REGISTERED, 'Москва'), address(BX_ADDRESS_TYPE.PRIMARY, '')],
                current: null,
            },
        });
        // основные: 2 (заполнено 1); адреса 2 × 3 (заполнено 3 + 2); банка нет
        expect(pushRqProgress(RQ_TYPE.FIZ, rq)).toEqual({ filled: 6, total: 8 });
    });

    it('согласована с validatePushRq: нет пропусков — нет недостающего', () => {
        const rq = record({ address: { items: [address(BX_ADDRESS_TYPE.REGISTERED, 'Москва')], current: null } });
        const progress = pushRqProgress(RQ_TYPE.FIZ, rq);
        expect(progress).toEqual({ filled: 3, total: 3 });
        expect(validatePushRq(RQ_TYPE.FIZ, rq)).toEqual([]);
    });

    it('пропуск в адресе виден и в тексте, и в счёте', () => {
        const rq = record({ address: { items: [address(BX_ADDRESS_TYPE.REGISTERED, '')], current: null } });
        expect(pushRqProgress(RQ_TYPE.FIZ, rq)).toEqual({ filled: 2, total: 3 });
        expect(validatePushRq(RQ_TYPE.FIZ, rq)).toEqual(['Юридический адрес: address_city']);
    });

    it('в реквизите нет обязательных полей: 0 из 0', () => {
        expect(pushRqProgress(RQ_TYPE.FIZ, record())).toEqual({ filled: 0, total: 0 });
    });
});
