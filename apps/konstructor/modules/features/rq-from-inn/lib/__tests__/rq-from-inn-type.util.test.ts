import { describe, expect, it } from 'vitest';
import type { RqLookupParty } from '@/modules/entities/bx-rq/model/dto';
import { RQ_TYPE } from '@/modules/entities/bx-rq/model/types';
import {
    buildRqFromInnTypeOptions,
    innTypeHint,
    isRqTypeFitInn,
    pickInitialTypeCode,
    resolveRqFromInnCurrentType,
    typeMismatchNote,
} from '../rq-from-inn-type.util';

const ORG_INN = '7707083893';
const IP_INN = '500100732259';

const party = (patch: Partial<RqLookupParty>): RqLookupParty =>
    ({
        type: 'LEGAL',
        branchType: 'MAIN',
        inn: ORG_INN,
        kpp: null,
        ogrn: null,
        fullName: null,
        shortName: null,
        opf: null,
        address: null,
        addressParts: null,
        directorName: null,
        directorPost: null,
        personName: null,
        okpo: null,
        oktmo: null,
        okved: null,
        status: 'ACTIVE',
        registrationDate: null,
        ...patch,
    }) as RqLookupParty;

const LEGAL = party({ type: 'LEGAL', inn: ORG_INN });
const INDIVIDUAL = party({ type: 'INDIVIDUAL', inn: IP_INN });

/** Пункты поля «Тип клиента», как у чипа в шапке. */
const HEADER_ITEMS = [
    { code: 'commerc', name: 'Коммерческие' },
    { code: 'state', name: 'Бюджетники' },
    { code: 'ip', name: 'ИП' },
    { code: 'fiz', name: 'Физ. лицо' },
    { code: 'layer', name: 'Адвокаты' },
];
const OPTIONS = buildRqFromInnTypeOptions(HEADER_ITEMS);

describe('варианты типа клиента', () => {
    it('те же пункты, что у чипа в шапке, с пресетом реквизита за каждым', () => {
        expect(OPTIONS.map(option => [option.code, option.label, option.rqType])).toEqual([
            ['commerc', 'Коммерческие', RQ_TYPE.ORGANIZATION],
            ['state', 'Бюджетники', RQ_TYPE.BUDGET],
            ['ip', 'ИП', RQ_TYPE.IP],
            ['fiz', 'Физ. лицо', RQ_TYPE.FIZ],
            ['layer', 'Адвокаты', RQ_TYPE.FIZ],
        ]);
    });

    it('пункт без пресета реквизитов пропускается', () => {
        expect(buildRqFromInnTypeOptions([{ code: 'other', name: 'Прочие' }, ...HEADER_ITEMS.slice(0, 1)])).toHaveLength(1);
        expect(buildRqFromInnTypeOptions(null)).toEqual([]);
    });
});

describe('заданный тип клиента', () => {
    it('компания ведёт, без неё сделка, нигде — null', () => {
        expect(resolveRqFromInnCurrentType({ companyCode: 'ip', dealCode: 'commerc' })).toEqual({ code: 'ip', source: 'company' });
        expect(resolveRqFromInnCurrentType({ companyCode: null, dealCode: 'commerc' })).toEqual({ code: 'commerc', source: 'deal' });
        expect(resolveRqFromInnCurrentType({ companyCode: null, dealCode: null })).toBeNull();
    });
});

describe('тип и длина ИНН', () => {
    it('10 цифр — только организации, 12 — ИП и физлица, иное ничего не ограничивает', () => {
        expect(isRqTypeFitInn(RQ_TYPE.ORGANIZATION, ORG_INN)).toBe(true);
        expect(isRqTypeFitInn(RQ_TYPE.BUDGET, ORG_INN)).toBe(true);
        expect(isRqTypeFitInn(RQ_TYPE.IP, ORG_INN)).toBe(false);
        expect(isRqTypeFitInn(RQ_TYPE.FIZ, IP_INN)).toBe(true);
        expect(isRqTypeFitInn(RQ_TYPE.ORGANIZATION, IP_INN)).toBe(false);
        expect(isRqTypeFitInn(RQ_TYPE.IP, '12345')).toBe(true);
        expect(innTypeHint(ORG_INN)).toContain('10 цифр');
        expect(innTypeHint('12345')).toBeNull();
    });
});

describe('предвыбор типа', () => {
    const pick = (input: Partial<Parameters<typeof pickInitialTypeCode>[0]>) =>
        pickInitialTypeCode({ options: OPTIONS, party: null, current: null, inn: ORG_INN, ...input });

    it('заданный тип сходится с найденным: он и остаётся', () => {
        expect(pick({ party: LEGAL, current: { code: 'state', source: 'company' } })).toBe('state');
        expect(pick({ party: INDIVIDUAL, inn: IP_INN, current: { code: 'ip', source: 'company' } })).toBe('ip');
    });

    it('заданный тип расходится с найденным: тип по реестру', () => {
        expect(pick({ party: LEGAL, current: { code: 'ip', source: 'company' } })).toBe('commerc');
        expect(pick({ party: INDIVIDUAL, inn: IP_INN, current: { code: 'fiz', source: 'company' } })).toBe('ip');
    });

    it('тип не задан: тип по реестру', () => {
        expect(pick({ party: LEGAL })).toBe('commerc');
        expect(pick({ party: INDIVIDUAL, inn: IP_INN })).toBe('ip');
    });

    it('на портале нет «Коммерческих»: первый подходящий к организации пункт', () => {
        const options = buildRqFromInnTypeOptions(HEADER_ITEMS.filter(item => item.code !== 'commerc'));
        expect(pickInitialTypeCode({ options, party: LEGAL, current: null, inn: ORG_INN })).toBe('state');
    });

    it('данных нет: заданный тип, если подходит к ИНН, иначе выбор за менеджером', () => {
        expect(pick({ current: { code: 'state', source: 'deal' } })).toBe('state');
        expect(pick({ current: { code: 'ip', source: 'company' } })).toBeNull();
        expect(pick({})).toBeNull();
    });
});

describe('пометка о расхождении типа', () => {
    const note = (input: Partial<Parameters<typeof typeMismatchNote>[0]>) =>
        typeMismatchNote({ options: OPTIONS, party: null, current: null, ...input });

    it('в компании ИП, по ИНН организация', () => {
        expect(note({ party: LEGAL, current: { code: 'ip', source: 'company' } })).toBe(
            'В компании указан «ИП», по ИНН это организация.',
        );
    });

    it('в сделке физлицо, по ИНН ИП', () => {
        expect(note({ party: INDIVIDUAL, current: { code: 'fiz', source: 'deal' } })).toBe(
            'В сделке указан «Физ. лицо», по ИНН это ИП.',
        );
    });

    it('сходится, тип не задан или данных нет — пометки нет', () => {
        expect(note({ party: LEGAL, current: { code: 'state', source: 'company' } })).toBeNull();
        expect(note({ party: LEGAL })).toBeNull();
        expect(note({ current: { code: 'ip', source: 'company' } })).toBeNull();
    });
});
