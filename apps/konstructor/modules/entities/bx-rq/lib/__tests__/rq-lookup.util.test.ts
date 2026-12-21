import { describe, expect, it } from 'vitest';
import type { RqLookupBank, RqLookupParty } from '../../model/dto';
import { CONTRACT_RQ_GROUP, RQ_TYPE, type RqItem } from '../../model/types';
import {
    addressFieldValues,
    bankFieldValues,
    canLookupByBic,
    canLookupByInn,
    confirmedChanges,
    codesToBlur,
    filledCount,
    lookupOutcome,
    parseLookupError,
    partyAddressValues,
    partyFieldValues,
    partyOptionLabel,
    partyStatusWarning,
    sameValue,
    sortParties,
    partyTypeWarning,
    pickAddressValues,
    planBankFill,
    planLookupFill,
    planPartyFill,
} from '../rq-lookup.util';

const ORG_INN = '7707083893';
const IP_INN = '500100732259';

const field = (code: string, value = '', name = code): RqItem => ({
    type: 'string',
    name,
    value,
    code,
    isRequired: false,
    includes: [RQ_TYPE.ORGANIZATION, RQ_TYPE.IP],
    group: CONTRACT_RQ_GROUP.RQ,
    isActive: true,
    isDisable: false,
    order: 1,
});

const party = (patch: Partial<RqLookupParty> = {}): RqLookupParty => ({
    type: 'LEGAL',
    branchType: 'MAIN',
    inn: ORG_INN,
    kpp: '773601001',
    ogrn: '1027700132195',
    fullName: 'ПАО СБЕРБАНК',
    shortName: 'СБЕРБАНК',
    opf: 'ПАО',
    address: '117312, г Москва, ул Вавилова, д 19',
    addressParts: {
        postalCode: '117312',
        region: 'г Москва',
        area: null,
        city: null,
        settlement: null,
        street: 'ул Вавилова',
        house: 'д 19',
        block: null,
        flat: null,
        stead: null,
        room: null,
    },
    directorName: 'Греф Герман Оскарович',
    directorPost: 'Президент',
    personName: null,
    okpo: '00032537',
    oktmo: '45397000',
    okved: '64.19',
    status: 'ACTIVE',
    registrationDate: null,
    ...patch,
});

const individual = (patch: Partial<RqLookupParty> = {}): RqLookupParty =>
    party({
        type: 'INDIVIDUAL',
        branchType: null,
        inn: IP_INN,
        kpp: null,
        ogrn: '304500116000157',
        fullName: 'Индивидуальный предприниматель Иванов Иван Иванович',
        shortName: 'ИП Иванов И.И.',
        addressParts: null,
        directorName: null,
        directorPost: null,
        personName: 'ИВАНОВ ИВАН ИВАНОВИЧ',
        okpo: null,
        ...patch,
    });

describe('partyFieldValues', () => {
    it('организация: названия, КПП, ОГРН, ОКПО, руководитель с должностью', () => {
        expect(partyFieldValues(party())).toEqual({
            shortname: 'СБЕРБАНК',
            fullname: 'ПАО СБЕРБАНК',
            kpp: '773601001',
            ogrn: '1027700132195',
            okpo: '00032537',
            director: 'Греф Герман Оскарович',
            position: 'Президент',
        });
    });

    it('должность и ФИО руководителя ЗАГЛАВНЫМИ приводятся к обычному виду', () => {
        const values = partyFieldValues(party({ directorPost: 'ГЕНЕРАЛЬНЫЙ ДИРЕКТОР', directorName: 'ГРЕФ ГЕРМАН ОСКАРОВИЧ' }));
        expect(values.position).toBe('Генеральный директор');
        expect(values.director).toBe('Греф Герман Оскарович');
        // уже нормальный вид не трогаем
        expect(partyFieldValues(party({ directorPost: 'Генеральный директор ООО' })).position).toBe(
            'Генеральный директор ООО',
        );
    });

    it('ИП: фамилия, имя, отчество, ОГРНИП; ЗАГЛАВНЫЕ буквы приводятся к обычным', () => {
        expect(partyFieldValues(individual())).toEqual({
            ogrnip: '304500116000157',
            last_name: 'Иванов',
            first_name: 'Иван',
            second_name: 'Иванович',
        });
    });

    it('ИП без отчества: поле отчества пустым не пишем', () => {
        const values = partyFieldValues(individual({ personName: 'Иванов Иван' }));
        expect(values.second_name).toBeUndefined();
        expect(values.first_name).toBe('Иван');
    });

    it('ИП, ФИО которого нет: названия из реестра как есть', () => {
        const values = partyFieldValues(individual({ personName: null }));
        expect(values.last_name).toBeUndefined();
        expect(values.fullname).toBe('Индивидуальный предприниматель Иванов Иван Иванович');
        expect(values.shortname).toBe('ИП Иванов И.И.');
    });

    it('тип null: по длине ИНН; 12 цифр это ИП, 10 это организация', () => {
        expect(partyFieldValues(individual({ type: null })).ogrnip).toBe('304500116000157');
        expect(partyFieldValues(party({ type: null })).kpp).toBe('773601001');
    });

    it('пустые поля ответа не попадают в значения; одно название заменяет второе', () => {
        const values = partyFieldValues(
            party({ shortName: null, kpp: null, ogrn: '  ', okpo: null, directorName: null, directorPost: null }),
        );
        expect(values).toEqual({ shortname: 'ПАО СБЕРБАНК', fullname: 'ПАО СБЕРБАНК' });
    });
});

describe('адрес', () => {
    it('части адреса ложатся в поля Битрикса, страна добавляется', () => {
        expect(addressFieldValues(party().addressParts)).toEqual({
            address_postal_code: '117312',
            address_province: 'г Москва',
            address_1: 'ул Вавилова, д 19',
            address_country: 'Россия',
        });
    });

    it('город с посёлком, корпус и квартира собираются через запятую', () => {
        const values = addressFieldValues({
            ...party().addressParts!,
            city: 'г Подольск',
            settlement: 'п Дубровицы',
            block: 'к 2',
            flat: 'оф 5',
        });
        expect(values.address_city).toBe('г Подольск, п Дубровицы');
        expect(values.address_1).toBe('ул Вавилова, д 19, к 2');
        expect(values.address_2).toBe('оф 5');
    });

    it('нет частей, но есть строка: строка целиком в address_1', () => {
        expect(partyAddressValues(party({ addressParts: null }))).toEqual({
            address_1: '117312, г Москва, ул Вавилова, д 19',
            address_country: 'Россия',
        });
        expect(partyAddressValues(party({ addressParts: null, address: null }))).toEqual({});
    });

    it('в запись идут только поля, которые есть у адреса реквизита', () => {
        const picked = pickAddressValues(addressFieldValues(party().addressParts), [
            field('address_1'),
            field('address_city'),
        ]);
        // кода нет в ответе: поле очищается, прежняя часть старого адреса не остаётся
        expect(picked).toEqual({ address_1: 'ул Вавилова, д 19', address_city: '' });
        expect(pickAddressValues({}, [field('address_1')])).toEqual({});
    });
});

describe('planLookupFill: введённое не затирается', () => {
    const fields = [field('shortname'), field('fullname'), field('kpp'), field('okpo')];

    it('пустое поле заполняется, совпадающее не трогаем', () => {
        const plan = planLookupFill(partyFieldValues(party()), fields, { kpp: '773601001' });
        expect(plan.fill).toEqual({ shortname: 'СБЕРБАНК', fullname: 'ПАО СБЕРБАНК', okpo: '00032537' });
        expect(plan.replace).toEqual([]);
    });

    it('другой текст уходит в «заменить», а не в заполнение', () => {
        const plan = planLookupFill(partyFieldValues(party()), fields, { shortname: 'Мой банк', kpp: '   ' });
        expect(plan.fill.shortname).toBeUndefined();
        expect(plan.fill.kpp).toBe('773601001');
        expect(plan.replace).toEqual([
            { code: 'shortname', label: 'shortname', current: 'Мой банк', next: 'СБЕРБАНК' },
        ]);
    });

    it('полей, которых нет в окне, это не касается', () => {
        const plan = planLookupFill(partyFieldValues(party()), [field('kpp')], {});
        expect(Object.keys(plan.fill)).toEqual(['kpp']);
    });

    it('выбор и файл в заполнение не попадают', () => {
        const select = { ...field('kpp'), type: 'select', items: [], value: null } as unknown as RqItem;
        expect(planLookupFill({ kpp: '1' }, [select], {})).toEqual({ fill: {}, replace: [] });
    });
});

describe('planPartyFill: адрес и предупреждения', () => {
    const base = [field('kpp')];
    const addressFields = [field('address_1'), field('address_province'), field('address_country')];

    it('пустой адрес заполняется; другой ждёт согласия; такой же не трогаем', () => {
        const fill = planPartyFill(party(), RQ_TYPE.ORGANIZATION, base, {}, addressFields);
        expect(fill.address.kind).toBe('fill');
        expect(fill.address.values).toEqual({
            address_1: 'ул Вавилова, д 19',
            address_province: 'г Москва',
            address_country: 'Россия',
        });

        const filledFields = [field('address_1', 'Другая ул, 5'), field('address_province'), field('address_country')];
        const replace = planPartyFill(party(), RQ_TYPE.ORGANIZATION, base, {}, filledFields);
        expect(replace.address.kind).toBe('replace');
        expect(replace.address.currentLine).toBe('Другая ул, 5');

        const same = planPartyFill(
            party(),
            RQ_TYPE.ORGANIZATION,
            base,
            {},
            addressFields.map(item => ({ ...item, value: fill.address.values[item.code] ?? '' }) as RqItem),
        );
        expect(same.address.kind).toBe('same');
    });

    it('нет юридического адреса у реквизита: адрес не пишем', () => {
        expect(planPartyFill(party(), RQ_TYPE.ORGANIZATION, base, {}, null).address.kind).toBe('none');
    });

    it('предупреждения: ликвидирована и не тот тип реквизита', () => {
        const plan = planPartyFill(party({ status: 'LIQUIDATED' }), RQ_TYPE.IP, base, {}, null);
        expect(plan.warnings).toEqual([
            'Организация ликвидирована',
            'По этому ИНН найдена организация, а реквизит типа ИП: подошли не все поля',
        ]);
        expect(planPartyFill(party(), RQ_TYPE.ORGANIZATION, base, {}, null).warnings).toEqual([]);
    });

    it('счёт заполненного: поля плюс пустой адрес', () => {
        const plan = planPartyFill(party(), RQ_TYPE.ORGANIZATION, base, {}, addressFields);
        expect(filledCount(plan)).toBe(2);
    });
});

describe('статусы и подписи', () => {
    it('статус организации и ИП', () => {
        expect(partyStatusWarning(party({ status: 'LIQUIDATING' }))).toBe('Организация в стадии ликвидации');
        expect(partyStatusWarning(individual({ status: 'LIQUIDATED' }))).toBe('Деятельность ИП прекращена');
        expect(partyStatusWarning(party({ status: null }))).toBeNull();
        expect(partyStatusWarning(party())).toBeNull();
    });

    it('тип: совпавший не предупреждает, ИП в реквизите организации предупреждает', () => {
        expect(partyTypeWarning(individual(), RQ_TYPE.IP)).toBeNull();
        expect(partyTypeWarning(individual(), RQ_TYPE.ORGANIZATION)).toContain('найден ИП');
    });

    it('подпись филиала: название, КПП, головная или филиал, адрес', () => {
        expect(partyOptionLabel(party({ branchType: 'BRANCH' }))).toEqual({
            title: 'СБЕРБАНК',
            meta: 'КПП 773601001 · филиал · действующая · ОГРН 1027700132195 · 117312, г Москва, ул Вавилова, д 19',
        });
        expect(partyOptionLabel(party({ shortName: null, fullName: null, kpp: null, address: null, branchType: null, ogrn: null, status: null }))).toEqual({
            title: ORG_INN,
            meta: '',
        });
    });

    it('исход поиска: пусто, одна запись, несколько', () => {
        expect(lookupOutcome([])).toBe('empty');
        expect(lookupOutcome([party()])).toBe('single');
        expect(lookupOutcome([party(), party({ kpp: '773602002', branchType: 'BRANCH' })])).toBe('choose');
    });
});

describe('codesToBlur', () => {
    it('руководитель и должность по отдельности, три имени ИП за один проход', () => {
        expect(codesToBlur(['kpp', 'director', 'position'])).toEqual(['director', 'position']);
        expect(codesToBlur(['last_name', 'first_name', 'second_name', 'ogrnip'])).toEqual(['last_name']);
        expect(codesToBlur(['kpp', 'okpo'])).toEqual([]);
    });
});

describe('банк', () => {
    const bank = (patch: Partial<RqLookupBank> = {}): RqLookupBank => ({
        bic: '044525225',
        name: 'ПАО СБЕРБАНК',
        shortName: 'СБЕРБАНК',
        correspondentAccount: '30101810400000000225',
        address: 'г Москва, ул Вавилова, д 19',
        swift: 'SABRRUMM',
        inn: '7707083893',
        kpp: '773601001',
        registrationNumber: '1481',
        status: 'ACTIVE',
        ...patch,
    });

    it('название, корр. счёт, адрес', () => {
        expect(bankFieldValues(bank())).toEqual({
            bank_name: 'ПАО СБЕРБАНК',
            bank_kc: '30101810400000000225',
            bank_address: 'г Москва, ул Вавилова, д 19',
        });
        expect(bankFieldValues(bank({ name: null, address: null })).bank_name).toBe('СБЕРБАНК');
    });

    it('введённое название не затирается без согласия', () => {
        const plan = planBankFill(bank(), [field('bank_name'), field('bank_kc'), field('bank_address')], {
            bank_name: 'Мой банк',
        });
        expect(plan.fill).toEqual({
            bank_kc: '30101810400000000225',
            bank_address: 'г Москва, ул Вавилова, д 19',
        });
        expect(plan.replace.map(change => change.code)).toEqual(['bank_name']);
    });

    it('банк в ликвидации: предупреждение', () => {
        expect(planBankFill(bank({ status: 'LIQUIDATING' }), [], {}).warnings).toEqual(['Банк в стадии ликвидации']);
    });
});

describe('активность кнопок', () => {
    it('по ИНН: нужен включённый поиск, верный ИНН нужной длины и свободный запрос', () => {
        expect(canLookupByInn(ORG_INN, RQ_TYPE.ORGANIZATION, true, false)).toBe(true);
        expect(canLookupByInn(IP_INN, RQ_TYPE.IP, true, false)).toBe(true);
        expect(canLookupByInn(ORG_INN, RQ_TYPE.ORGANIZATION, false, false)).toBe(false);
        expect(canLookupByInn(ORG_INN, RQ_TYPE.ORGANIZATION, true, true)).toBe(false);
        expect(canLookupByInn('7707083894', RQ_TYPE.ORGANIZATION, true, false)).toBe(false);
        expect(canLookupByInn(IP_INN, RQ_TYPE.ORGANIZATION, true, false)).toBe(false);
        expect(canLookupByInn('77070', RQ_TYPE.ORGANIZATION, true, false)).toBe(false);
        expect(canLookupByInn('', RQ_TYPE.ORGANIZATION, true, false)).toBe(false);
    });

    it('физлицам поиск не предлагается', () => {
        expect(canLookupByInn(IP_INN, RQ_TYPE.FIZ, true, false)).toBe(false);
        expect(canLookupByInn(ORG_INN, undefined, true, false)).toBe(false);
    });

    it('по БИК: ровно 9 цифр', () => {
        expect(canLookupByBic('044525225', true, false)).toBe(true);
        expect(canLookupByBic(' 044525225 ', true, false)).toBe(true);
        expect(canLookupByBic('04452522', true, false)).toBe(false);
        expect(canLookupByBic('04452522a', true, false)).toBe(false);
        expect(canLookupByBic('044525225', false, false)).toBe(false);
        expect(canLookupByBic('044525225', true, true)).toBe(false);
    });
});

describe('parseLookupError', () => {
    const rejected = (status: number, data: unknown) => ({
        isAxiosError: true,
        response: { status, data },
    });

    it('400 с кодом: текст message из ответа', () => {
        const failure = parseLookupError(
            rejected(400, { resultCode: 1, message: 'Укажите верный ИНН', code: 'REQUISITES_INVALID_INPUT' }),
        );
        expect(failure).toEqual({ message: 'Укажите верный ИНН', code: 'REQUISITES_INVALID_INPUT', disabled: false });
    });

    it('REQUISITES_DISABLED просит скрыть кнопку', () => {
        const failure = parseLookupError(
            rejected(400, { resultCode: 1, message: 'Поиск выключен', code: 'REQUISITES_DISABLED' }),
        );
        expect(failure.disabled).toBe(true);
    });

    it('лимит и недоступность: не скрывают кнопку', () => {
        expect(
            parseLookupError(rejected(400, { resultCode: 1, message: 'Слишком часто', code: 'REQUISITES_RATE_LIMIT' }))
                .disabled,
        ).toBe(false);
        expect(
            parseLookupError(rejected(400, { resultCode: 1, message: 'Сервис недоступен', code: 'REQUISITES_UNAVAILABLE' }))
                .code,
        ).toBe('REQUISITES_UNAVAILABLE');
    });

    it('сеть и 5xx без текста: русские тексты, кода нет', () => {
        expect(parseLookupError({ isAxiosError: true, message: 'Network Error' })).toEqual({
            message: 'Нет связи с сервером. Проверьте соединение и повторите.',
            code: null,
            disabled: false,
        });
        expect(parseLookupError(rejected(502, '<html>')).message).toBe('Сервер временно недоступен. Повторите чуть позже.');
    });

    it('текст сервера без известного кода REQUISITES_* не показываем: запасной русский', () => {
        const fallback = 'Поиск не сработал. Заполните данные вручную.';
        expect(parseLookupError(rejected(400, { message: 'Что-то новое', code: 'REQUISITES_SOMETHING_NEW' }))).toEqual({
            message: fallback,
            code: null,
            disabled: false,
        });
        expect(parseLookupError(rejected(401, { message: 'Unauthorized' })).message).toBe(fallback);
        expect(parseLookupError(rejected(403, { message: 'Forbidden resource' })).message).toBe(fallback);
        expect(parseLookupError(rejected(400, { message: ['inn must be a string'] })).message).toBe(fallback);
        expect(parseLookupError(rejected(500, { message: 'Internal server error' })).message).toBe(
            'Сервер временно недоступен. Повторите чуть позже.',
        );
    });

    it('не ошибка запроса: запасной текст', () => {
        expect(parseLookupError(undefined).message).toBe('Поиск не сработал. Заполните данные вручную.');
    });
});

describe('сравнение без лишних «Заменить»', () => {
    it('коды сравниваются по цифрам', () => {
        expect(sameValue('inn', '7707 083893', '7707083893')).toBe(true);
        expect(sameValue('kpp', '773601001 ', '773601001')).toBe(true);
        expect(sameValue('bank_kc', '30101 810 4000 0000 0225', '30101810400000000225')).toBe(true);
        expect(sameValue('address_postal_code', '117 312', '117312')).toBe(true);
        expect(sameValue('ogrn', '1027700132195', '1027700132196')).toBe(false);
    });

    it('тексты без учёта регистра, пробелов и вида кавычек', () => {
        expect(sameValue('fullname', 'ООО  «Ромашка»', 'ооо "ромашка"')).toBe(true);
        expect(sameValue('fullname', 'ООО “Ромашка”', 'ООО «Ромашка»')).toBe(true);
        expect(sameValue('fullname', 'ООО Ромашка', 'ООО Лютик')).toBe(false);
    });

    it('страна: Россия, Российская Федерация и пусто это одно и то же', () => {
        expect(sameValue('address_country', 'Российская Федерация', 'Россия')).toBe(true);
        expect(sameValue('address_country', '', 'Россия')).toBe(true);
        expect(sameValue('address_country', 'Казахстан', 'Россия')).toBe(false);
    });

    it('планы не предлагают заменить то, что отличается только видом', () => {
        const plan = planLookupFill(
            { kpp: '773601001', shortname: 'ООО "Ромашка"' },
            [field('kpp'), field('shortname')],
            { kpp: '773601001 ', shortname: 'ооо «ромашка»' },
        );
        expect(plan).toEqual({ fill: {}, replace: [] });
    });
});

describe('адрес: замена целиком и отложенный адрес', () => {
    const fields = [field('address_1'), field('address_2'), field('address_region'), field('address_country')];

    it('прежние части, которых нет в ответе, очищаются: «кв. 5» и «район X» не остаются', () => {
        const old = [
            field('address_1', 'ул Ленина, д 1'),
            field('address_2', 'кв. 5'),
            field('address_region', 'район X'),
            field('address_country', 'Россия'),
        ];
        const plan = planPartyFill(party(), RQ_TYPE.ORGANIZATION, [], {}, old);
        expect(plan.address.kind).toBe('replace');
        expect(plan.address.values.address_2).toBe('');
        expect(plan.address.values.address_region).toBe('');
        expect(plan.address.values.address_1).toBe('ул Вавилова, д 19');
        expect(plan.address.nextLine).toBe('ул Вавилова, д 19, Россия');
        expect(plan.address.currentLine).toBe('ул Ленина, д 1, кв. 5, район X, Россия');
    });

    it('страна России в записанном адресе, а остальное пусто: адрес считается пустым', () => {
        const withCountry = fields.map(item => (item.code === 'address_country' ? field('address_country', 'Российская Федерация') : item));
        expect(planPartyFill(party(), RQ_TYPE.ORGANIZATION, [], {}, withCountry).address.kind).toBe('fill');
    });

    it('сравнение идёт с уже отложенным адресом, если он есть', () => {
        const first = planPartyFill(party(), RQ_TYPE.ORGANIZATION, [], {}, fields).address;
        expect(first.kind).toBe('fill');
        const sameAgain = planPartyFill(party(), RQ_TYPE.ORGANIZATION, [], {}, fields, first.values);
        expect(sameAgain.address.kind).toBe('same');
        const other = party({ addressParts: { ...party().addressParts!, street: 'Невский пр-кт', house: 'д 10' } });
        const replace = planPartyFill(other, RQ_TYPE.ORGANIZATION, [], {}, fields, first.values);
        expect(replace.address.kind).toBe('replace');
        expect(replace.address.currentLine).toContain('ул Вавилова');
    });
});

describe('confirmedChanges: правка, пока висел список', () => {
    const changes = [
        { code: 'shortname', label: 'Название', current: 'Мой банк', next: 'СБЕРБАНК' },
        { code: 'kpp', label: 'КПП', current: '111111111', next: '773601001' },
        { code: 'okpo', label: 'ОКПО', current: '1', next: '00032537' },
    ];

    it('поле, которое менеджер поправил, не перезаписывается; ставшее равным ответу выбрасывается', () => {
        const result = confirmedChanges(changes, { shortname: 'Мой банк ', kpp: '773601001', okpo: '999' });
        expect(result.map(change => change.code)).toEqual(['shortname']);
    });
});

describe('выбор записи', () => {
    it('действующие первыми, подпись со статусом и ОГРН', () => {
        const items = [
            party({ status: 'LIQUIDATED', kpp: '1' }),
            party({ status: 'ACTIVE', kpp: '2' }),
            party({ status: 'ACTIVE', kpp: '3' }),
        ];
        expect(sortParties(items).map(item => item.kpp)).toEqual(['2', '3', '1']);
        expect(partyOptionLabel(items[0]!).meta).toContain('ликвидирована');
        expect(partyOptionLabel(items[0]!).meta).toContain('ОГРН 1027700132195');
    });
});
