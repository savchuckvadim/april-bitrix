import { describe, expect, it } from 'vitest';
import type { RqLookupParty } from '@/modules/entities/bx-rq/model/dto';
import { CONTRACT_RQ_GROUP, RQ_TYPE, type RqItem } from '@/modules/entities/bx-rq/model/types';
import { buildRqFromInnFill } from '../rq-from-inn-fill.util';

const field = (code: string): RqItem => ({
    type: 'string',
    name: code,
    value: '',
    code,
    isRequired: false,
    includes: [RQ_TYPE.ORGANIZATION, RQ_TYPE.IP, RQ_TYPE.FIZ],
    group: CONTRACT_RQ_GROUP.RQ,
    isActive: true,
    isDisable: false,
    order: 1,
});

const party = (patch: Partial<RqLookupParty>): RqLookupParty =>
    ({
        type: 'LEGAL',
        branchType: 'MAIN',
        inn: '7707083893',
        kpp: '773601001',
        ogrn: '1027700132195',
        fullName: 'ПАО «Ромашка»',
        shortName: 'ПАО «Ромашка»',
        opf: null,
        address: 'г Москва, ул Вавилова, д 19',
        addressParts: { postalCode: '117312', region: 'г Москва', city: 'г Москва', street: 'ул Вавилова', house: 'д 19' },
        directorName: 'ИВАНОВ ИВАН ИВАНОВИЧ',
        directorPost: 'ПРЕЗИДЕНТ',
        personName: null,
        okpo: null,
        oktmo: null,
        okved: null,
        status: 'ACTIVE',
        registrationDate: null,
        ...patch,
    }) as RqLookupParty;

const ORG_FIELDS = ['inn', 'kpp', 'ogrn', 'fullname', 'shortname', 'director', 'position', 'director_case'].map(field);
const IP_FIELDS = ['inn', 'ogrnip', 'last_name', 'first_name', 'second_name', 'personName'].map(field);
const ADDRESS = ['address_country', 'address_postal_code', 'address_city', 'address_1'].map(field);

describe('значения нового реквизита по ИНН', () => {
    it('организация: поля пресета из реестра, ИНН компании, юридический адрес, падежи директора', () => {
        const fill = buildRqFromInnFill({
            inn: ' 7707 083893 ',
            party: party({}),
            rqType: RQ_TYPE.ORGANIZATION,
            fields: ORG_FIELDS,
            addressFields: ADDRESS,
        });
        expect(fill.values).toMatchObject({
            inn: '7707083893',
            kpp: '773601001',
            ogrn: '1027700132195',
            shortname: 'ПАО «Ромашка»',
            director: 'Иванов Иван Иванович',
            position: 'Президент',
        });
        expect(fill.blur).toEqual(['director', 'position']);
        expect(fill.address).toMatchObject({ address_postal_code: '117312', address_1: 'ул Вавилова, д 19', address_country: 'Россия' });
    });

    it('бюджетники берут пресет организации тем же разбором', () => {
        const fill = buildRqFromInnFill({
            inn: '7707083893',
            party: party({}),
            rqType: RQ_TYPE.BUDGET,
            fields: ORG_FIELDS,
            addressFields: ADDRESS,
        });
        expect(fill.values.kpp).toBe('773601001');
    });

    it('ИП: ОГРНИП и ФИО по частям, ФИО собирается одним пересчётом', () => {
        const fill = buildRqFromInnFill({
            inn: '500100732259',
            party: party({ type: 'INDIVIDUAL', inn: '500100732259', kpp: null, ogrn: '304500116000157', personName: 'ПЕТРОВ ПЁТР ПЕТРОВИЧ' }),
            rqType: RQ_TYPE.IP,
            fields: IP_FIELDS,
            addressFields: null,
        });
        expect(fill.values).toEqual({
            inn: '500100732259',
            ogrnip: '304500116000157',
            last_name: 'Петров',
            first_name: 'Пётр',
            second_name: 'Петрович',
        });
        expect(fill.blur).toEqual(['last_name']);
        expect(fill.address).toBeNull();
    });

    it('поля, которых нет в пресете портала, не пишутся', () => {
        const fill = buildRqFromInnFill({
            inn: '7707083893',
            party: party({}),
            rqType: RQ_TYPE.ORGANIZATION,
            fields: ['inn', 'shortname'].map(field),
            addressFields: null,
        });
        expect(Object.keys(fill.values).sort()).toEqual(['inn', 'shortname']);
    });

    it('физлицо: в реестре о человеке ничего нет, только ИНН', () => {
        const fill = buildRqFromInnFill({
            inn: '500100732259',
            party: party({ type: 'INDIVIDUAL', inn: '500100732259', personName: 'ПЕТРОВ ПЁТР ПЕТРОВИЧ' }),
            rqType: RQ_TYPE.FIZ,
            fields: IP_FIELDS,
            addressFields: ADDRESS,
        });
        expect(fill).toEqual({ values: { inn: '500100732259' }, blur: [], address: null });
    });

    it('данных нет: только ИНН', () => {
        const fill = buildRqFromInnFill({
            inn: '7707083893',
            party: null,
            rqType: RQ_TYPE.ORGANIZATION,
            fields: ORG_FIELDS,
            addressFields: ADDRESS,
        });
        expect(fill).toEqual({ values: { inn: '7707083893' }, blur: [], address: null });
    });
});
