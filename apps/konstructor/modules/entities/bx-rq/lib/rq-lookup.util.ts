import { digitsOf } from '@/modules/shared/lib/inn-validate.util';
import { requestErrorText } from '@/modules/shared/lib/request-error.util';
import type { RqLookupAddressParts, RqLookupBank, RqLookupErrorCode, RqLookupParty } from '../model/dto';
import {
    ADDRESS_RQ_ITEM_CODE,
    BANK_RQ_ITEM_CODE,
    RQ_ITEM_CODE,
    RQ_TYPE,
    type RqItem,
} from '../model/types';
import { checkRqInn } from './rq-inn-check.util';

/** Значения полей по коду поля реквизита, адреса или банка. */
export type RqFieldValues = Record<string, string>;

/** Что поиск делает с полем: заполняет пустое или предлагает заменить введённое. */
export interface RqLookupChange {
    code: string;
    label: string;
    current: string;
    next: string;
}

/** Разбор значений ответа по текущему содержимому полей окна. */
export interface RqLookupPlan {
    /** Пустые поля: заполняются сразу. */
    fill: RqFieldValues;
    /** Поля, где введено другое: меняются только после согласия менеджера. */
    replace: RqLookupChange[];
}

const clean = (value: string | null | undefined): string => (value ?? '').trim();

/** Из ответа реестра приходит и ЗАГЛАВНЫМИ буквами: ФИО приводим к виду «Иванов Иван». */
const properCase = (value: string): string =>
    value === value.toUpperCase()
        ? value.toLocaleLowerCase().replace(/(^|[\s-])(\p{L})/gu, (_, sep: string, letter: string) => sep + letter.toLocaleUpperCase())
        : value;

/** Строка целиком ЗАГЛАВНЫМИ («ГЕНЕРАЛЬНЫЙ ДИРЕКТОР»): первая буква заглавная, остальные строчные. */
const sentenceCase = (value: string): string =>
    value === value.toUpperCase() && value !== value.toLowerCase()
        ? value.charAt(0).toLocaleUpperCase() + value.slice(1).toLocaleLowerCase()
        : value;

const put = (values: RqFieldValues, code: string, value: string | null | undefined) => {
    const text = clean(value);
    if (text) values[code] = text;
};

/** ИП или юрлицо: тип из ответа, а если реестр его не назвал, по длине ИНН (12 цифр у ИП). */
export const isIndividualParty = (party: RqLookupParty): boolean => {
    if (party.type === 'INDIVIDUAL') return true;
    if (party.type === 'LEGAL') return false;
    return digitsOf(party.inn).length === 12;
};

/** Значения основных полей реквизита по ответу реестра. Кода поля нет в пресете портала: значение просто не применится. */
export const partyFieldValues = (party: RqLookupParty): RqFieldValues => {
    const values: RqFieldValues = {};
    put(values, RQ_ITEM_CODE.OKPO, party.okpo);

    if (!isIndividualParty(party)) {
        put(values, RQ_ITEM_CODE.SHORTNAME, party.shortName ?? party.fullName);
        put(values, RQ_ITEM_CODE.FULLNAME, party.fullName ?? party.shortName);
        put(values, RQ_ITEM_CODE.KPP, party.kpp);
        put(values, RQ_ITEM_CODE.OGRN, party.ogrn);
        put(values, RQ_ITEM_CODE.DIRECTOR_NAME, properCase(clean(party.directorName)));
        put(values, RQ_ITEM_CODE.DIRECTOR_POSITION, sentenceCase(clean(party.directorPost)));
        return values;
    }

    put(values, RQ_ITEM_CODE.OGRNIP, party.ogrn);
    const [lastName, firstName, ...rest] = clean(party.personName).split(/\s+/).filter(Boolean);
    if (lastName && firstName) {
        put(values, RQ_ITEM_CODE.LAST_NAME, properCase(lastName));
        put(values, RQ_ITEM_CODE.FIRST_NAME, properCase(firstName));
        put(values, RQ_ITEM_CODE.SECOND_NAME, properCase(rest.join(' ')));
    } else {
        // ФИО не разобрать: названия остаются из реестра как есть
        put(values, RQ_ITEM_CODE.SHORTNAME, party.shortName ?? party.fullName);
        put(values, RQ_ITEM_CODE.FULLNAME, party.fullName ?? party.shortName);
    }
    return values;
};

/** Части адреса одной строкой через запятую, пустые пропускаем. */
const joinParts = (...parts: Array<string | null | undefined>): string =>
    parts.map(clean).filter(Boolean).join(', ');

/** Значения полей адреса Битрикса по частям адреса из реестра. */
export const addressFieldValues = (parts: RqLookupAddressParts | null | undefined): RqFieldValues => {
    const values: RqFieldValues = {};
    if (!parts) return values;
    put(values, ADDRESS_RQ_ITEM_CODE.ADDRESS_POSTAL_CODE, parts.postalCode);
    put(values, ADDRESS_RQ_ITEM_CODE.ADDRESS_PROVINCE, parts.region);
    put(values, ADDRESS_RQ_ITEM_CODE.ADDRESS_REGION, parts.area);
    put(values, ADDRESS_RQ_ITEM_CODE.ADDRESS_CITY, joinParts(parts.city, parts.settlement));
    put(values, ADDRESS_RQ_ITEM_CODE.ADDRESS_1, joinParts(parts.street, parts.house, parts.block, parts.stead));
    put(values, ADDRESS_RQ_ITEM_CODE.ADDRESS_2, joinParts(parts.flat, parts.room));
    if (Object.keys(values).length > 0) put(values, ADDRESS_RQ_ITEM_CODE.ADDRESS_COUNTRY, 'Россия');
    return values;
};

/**
 * Адрес организации для записи в поля Битрикса. Нет разбора по частям, но есть
 * строка: она целиком уходит в `address_1`, чтобы адрес не потерялся.
 */
export const partyAddressValues = (party: RqLookupParty): RqFieldValues => {
    const parsed = addressFieldValues(party.addressParts);
    if (Object.keys(parsed).length > 0) return parsed;
    const line = clean(party.address);
    return line ? { [ADDRESS_RQ_ITEM_CODE.ADDRESS_1]: line, [ADDRESS_RQ_ITEM_CODE.ADDRESS_COUNTRY]: 'Россия' } : {};
};

/** Значения полей банка по ответу реестра; название берём полное, а нет его, краткое. */
export const bankFieldValues = (bank: RqLookupBank): RqFieldValues => {
    const values: RqFieldValues = {};
    put(values, BANK_RQ_ITEM_CODE.BANK_NAME, bank.name ?? bank.shortName);
    put(values, BANK_RQ_ITEM_CODE.BANK_KC, bank.correspondentAccount);
    put(values, BANK_RQ_ITEM_CODE.BANK_ADDRESS, bank.address);
    return values;
};

const DIGIT_CODES = new Set<string>([
    RQ_ITEM_CODE.INN,
    RQ_ITEM_CODE.KPP,
    RQ_ITEM_CODE.OGRN,
    RQ_ITEM_CODE.OGRNIP,
    RQ_ITEM_CODE.OKPO,
    BANK_RQ_ITEM_CODE.BANK_KC,
    BANK_RQ_ITEM_CODE.BANK_PC,
    BANK_RQ_ITEM_CODE.BANK_BIK,
    ADDRESS_RQ_ITEM_CODE.ADDRESS_POSTAL_CODE,
]);

const COUNTRY_RUSSIA = ['россия', 'российская федерация', 'рф'];

/** Вид значения для сравнения: коды по цифрам, тексты без регистра, лишних пробелов и вида кавычек. */
const comparable = (code: string, value: string | null | undefined): string => {
    const text = clean(value);
    if (DIGIT_CODES.has(code)) return digitsOf(text);
    const plain = text
        .toLocaleLowerCase()
        .replace(/[«»“”„‟"'`]/g, '"')
        .replace(/\s+/g, ' ')
        .trim();
    if (code === ADDRESS_RQ_ITEM_CODE.ADDRESS_COUNTRY) return !plain || COUNTRY_RUSSIA.includes(plain) ? 'россия' : plain;
    return plain;
};

/** Одно и то же значение поля: не повод показывать «Заменить». */
export const sameValue = (code: string, a: string | null | undefined, b: string | null | undefined): boolean =>
    comparable(code, a) === comparable(code, b);

/**
 * Что делать с каждым значением ответа. Применяются только поля, которые есть
 * в окне (набор полей задаёт пресет портала). Пустое поле заполняется; поле с
 * другим текстом уходит в `replace` и ждёт согласия; совпадающее не трогаем.
 * `current` берём из окна: там уже учтён ввод менеджера.
 */
export const planLookupFill = (
    values: RqFieldValues,
    fields: readonly RqItem[],
    current: RqFieldValues,
): RqLookupPlan => {
    const plan: RqLookupPlan = { fill: {}, replace: [] };
    for (const field of fields) {
        const next = values[field.code];
        if (!next || field.type === 'select' || field.type === 'file') continue;
        const existing = clean(current[field.code]);
        if (!existing) plan.fill[field.code] = next;
        else if (!sameValue(field.code, existing, next)) plan.replace.push({ code: field.code, label: field.name, current: existing, next });
    }
    return plan;
};

/** Адрес для записи в поля одной строкой: так он виден менеджеру в списке «будет заменено». */
export const addressLine = (fields: readonly RqItem[]): string =>
    fields
        .map(field => (field.type === 'select' || field.type === 'file' ? '' : clean(field.value)))
        .filter(value => value && value !== 'null')
        .join(', ');

/** Тот же порядок и состав, что у `addressLine`, но из значений ответа. */
export const addressValuesLine = (values: RqFieldValues, fields: readonly RqItem[]): string =>
    fields
        .map(field => values[field.code] ?? '')
        .filter(Boolean)
        .join(', ');

/** Поля адреса, которые пишутся текстом (выбор и файл поиск не трогает). */
const plainFields = (fields: readonly RqItem[]): RqItem[] =>
    fields.filter(field => field.type !== 'select' && field.type !== 'file');

/**
 * Значения для всех полей адреса реквизита: что есть в ответе, остальные пустые.
 * Тогда прежние части («кв. 5», «район X») не остаются от старого адреса.
 * В ответе ничего нет: пусто.
 */
export const pickAddressValues = (values: RqFieldValues, fields: readonly RqItem[]): RqFieldValues => {
    const codes = plainFields(fields).map(field => field.code);
    if (!codes.some(code => values[code])) return {};
    return Object.fromEntries(codes.map(code => [code, values[code] ?? '']));
};

/** Текущие значения полей адреса по кодам. */
export const addressFieldsValues = (fields: readonly RqItem[]): RqFieldValues =>
    Object.fromEntries(
        plainFields(fields).map(field => [field.code, field.type === 'select' || field.type === 'file' ? '' : clean(field.value)]),
    );

/** Коды, после записи которых надо пересчитать падежи и ФИО (так же, как после ручного ввода). */
const BLUR_AFTER_FILL = new Set<string>([
    RQ_ITEM_CODE.DIRECTOR_NAME,
    RQ_ITEM_CODE.DIRECTOR_POSITION,
    RQ_ITEM_CODE.LAST_NAME,
    RQ_ITEM_CODE.FIRST_NAME,
    RQ_ITEM_CODE.SECOND_NAME,
]);

/**
 * Какие поля пересчитать как при уходе из поля. Имена ИП собирают общее ФИО и
 * названия за один проход, поэтому из трёх имён достаточно одного.
 */
export const codesToBlur = (codes: readonly string[]): string[] => {
    const nameCodes = new Set<string>([RQ_ITEM_CODE.LAST_NAME, RQ_ITEM_CODE.FIRST_NAME, RQ_ITEM_CODE.SECOND_NAME]);
    let nameSeen = false;
    return codes.filter(code => {
        if (!BLUR_AFTER_FILL.has(code)) return false;
        if (!nameCodes.has(code)) return true;
        if (nameSeen) return false;
        nameSeen = true;
        return true;
    });
};

/** Предупреждение о статусе: ликвидирована, банкрот, реорганизуется. Действующая или без статуса: null. */
export const partyStatusWarning = (party: RqLookupParty): string | null => {
    const individual = isIndividualParty(party);
    switch (party.status) {
        case 'LIQUIDATED':
            return individual ? 'Деятельность ИП прекращена' : 'Организация ликвидирована';
        case 'LIQUIDATING':
            return 'Организация в стадии ликвидации';
        case 'BANKRUPT':
            return individual ? 'ИП признан банкротом' : 'Организация признана банкротом';
        case 'REORGANIZING':
            return 'Организация в стадии реорганизации';
        default:
            return null;
    }
};

/** Предупреждение, если в реестре нашёлся не тот тип, что у реквизита: поля применятся по тем, что есть. */
export const partyTypeWarning = (party: RqLookupParty, recordType: RQ_TYPE | undefined): string | null => {
    const individual = isIndividualParty(party);
    if (individual && recordType !== RQ_TYPE.IP) return 'По этому ИНН найден ИП, а реквизит другого типа: подошли не все поля';
    if (!individual && recordType === RQ_TYPE.IP) return 'По этому ИНН найдена организация, а реквизит типа ИП: подошли не все поля';
    return null;
};

/** Подпись варианта в выборе филиала: название, КПП, головная или филиал, адрес. */
const STATUS_TEXT: Record<string, string> = {
    ACTIVE: 'действующая',
    LIQUIDATING: 'ликвидируется',
    LIQUIDATED: 'ликвидирована',
    BANKRUPT: 'банкрот',
    REORGANIZING: 'реорганизуется',
};

/** Подпись варианта в выборе: название, КПП, головная или филиал, статус, ОГРН, адрес. */
export const partyOptionLabel = (party: RqLookupParty): { title: string; meta: string } => {
    const kind = party.branchType === 'BRANCH' ? 'филиал' : party.branchType === 'MAIN' ? 'головная' : '';
    const meta = [
        party.kpp ? `КПП ${party.kpp}` : '',
        kind,
        party.status ? (STATUS_TEXT[party.status] ?? '') : '',
        party.ogrn ? `ОГРН ${party.ogrn}` : '',
        clean(party.address),
    ]
        .filter(Boolean)
        .join(' · ');
    return { title: clean(party.shortName ?? party.fullName) || party.inn, meta };
};

/** Действующие записи первыми; порядок реестра внутри групп сохраняется. */
export const sortParties = (items: readonly RqLookupParty[]): RqLookupParty[] =>
    [...items].sort((a, b) => Number(b.status === 'ACTIVE') - Number(a.status === 'ACTIVE'));

/** Один результат заполняем сразу, несколько (филиалы) отдаём на выбор. */
export const lookupOutcome = (items: readonly RqLookupParty[]): 'empty' | 'single' | 'choose' =>
    items.length === 0 ? 'empty' : items.length === 1 ? 'single' : 'choose';

/** Кнопка «Заполнить по ИНН»: нужен включённый поиск, тип организация/ИП и ИНН, который прошёл проверку. */
export const canLookupByInn = (
    raw: string,
    recordType: RQ_TYPE | undefined,
    enabled: boolean,
    busy: boolean,
): boolean =>
    enabled &&
    !busy &&
    (recordType === RQ_TYPE.ORGANIZATION || recordType === RQ_TYPE.BUDGET || recordType === RQ_TYPE.IP) &&
    checkRqInn(raw, recordType)?.tone === 'ok';

/** Кнопка «Найти по БИК»: ровно 9 цифр. */
export const canLookupByBic = (raw: string, enabled: boolean, busy: boolean): boolean =>
    enabled && !busy && /^\d{9}$/.test(raw.trim());

export interface RqLookupFailure {
    message: string;
    code: RqLookupErrorCode | null;
    /** Сервер сказал «поиск выключен»: кнопку убираем до перезагрузки. */
    disabled: boolean;
}

const FALLBACK = 'Поиск не сработал. Заполните данные вручную.';

const LOOKUP_CODES: readonly string[] = [
    'REQUISITES_INVALID_INPUT',
    'REQUISITES_DISABLED',
    'REQUISITES_NOT_CONFIGURED',
    'REQUISITES_RATE_LIMIT',
    'REQUISITES_UNAVAILABLE',
];

const errorCodeOf = (error: unknown): RqLookupErrorCode | null => {
    if (typeof error !== 'object' || error === null) return null;
    const code = (error as { response?: { data?: { code?: unknown } } }).response?.data?.code;
    return typeof code === 'string' && LOOKUP_CODES.includes(code) ? (code as RqLookupErrorCode) : null;
};

/** Ошибка без тела ответа: от сервера остаются статус и признак запроса, чужие тексты не пройдут. */
const withoutBody = (error: unknown): unknown => {
    if (typeof error !== 'object' || error === null) return error;
    const source = error as { isAxiosError?: unknown; response?: { status?: unknown } | null };
    return {
        isAxiosError: source.isAxiosError,
        response: source.response ? { status: source.response.status } : null,
    };
};

/**
 * Ошибка поиска для менеджера. Текст `message` показываем только с известным
 * кодом `REQUISITES_*`. Остальное (401/403 сессии, массив валидатора, английские
 * тексты) заменяется русским: сеть и 5xx получают свои тексты, прочее запасной.
 * Код `REQUISITES_DISABLED` просит убрать кнопку.
 */
export const parseLookupError = (error: unknown): RqLookupFailure => {
    const code = errorCodeOf(error);
    return {
        message: requestErrorText(code ? error : withoutBody(error), FALLBACK),
        code,
        disabled: code === 'REQUISITES_DISABLED',
    };
};

/** Что делать с найденным юридическим адресом. */
export type RqAddressPlanKind = 'none' | 'fill' | 'same' | 'replace';

export interface RqAddressPlan {
    kind: RqAddressPlanKind;
    /** Значения по кодам полей адреса реквизита, которые есть у адреса. */
    values: RqFieldValues;
    currentLine: string;
    nextLine: string;
}

export interface RqPartyPlan extends RqLookupPlan {
    address: RqAddressPlan;
    /** Статус организации и несовпадение типа: показываются рядом с кнопкой. */
    warnings: string[];
}

const NO_ADDRESS: RqAddressPlan = { kind: 'none', values: {}, currentLine: '', nextLine: '' };

/**
 * Полный разбор найденной организации: основные поля, адрес, предупреждения.
 * Адрес считается одной единицей: пустой заполняется, другой ждёт согласия.
 * Нет юридического адреса у записи реквизита (`addressFields` null): адрес не пишем.
 */
export const planPartyFill = (
    party: RqLookupParty,
    recordType: RQ_TYPE | undefined,
    fields: readonly RqItem[],
    current: RqFieldValues,
    addressFields: readonly RqItem[] | null,
    /** Адрес, уже отложенный поиском для этого ИНН: сравниваем с ним, а не с записанным. */
    pendingAddress: RqFieldValues | null = null,
): RqPartyPlan => {
    const plan = planLookupFill(partyFieldValues(party), fields, current);
    const warnings = [partyStatusWarning(party), partyTypeWarning(party, recordType)].filter(
        (text): text is string => text !== null,
    );

    let address = NO_ADDRESS;
    if (addressFields) {
        const values = pickAddressValues(partyAddressValues(party), addressFields);
        if (Object.keys(values).length > 0) {
            const codes = plainFields(addressFields).map(field => field.code);
            const now = pendingAddress ?? addressFieldsValues(addressFields);
            const isEmpty = codes.every(code => code === ADDRESS_RQ_ITEM_CODE.ADDRESS_COUNTRY || !clean(now[code]));
            const isSame = codes.every(code => sameValue(code, now[code], values[code]));
            const kind: RqAddressPlanKind = isEmpty ? 'fill' : isSame ? 'same' : 'replace';
            const currentLine = codes
                .map(code => clean(now[code]))
                .filter(Boolean)
                .join(', ');
            address = { kind, values, currentLine, nextLine: addressValuesLine(values, addressFields) };
        }
    }
    return { ...plan, address, warnings };
};

/** Сколько полей будет заполнено сразу: основные и адрес одним полем. */
export const filledCount = (plan: RqPartyPlan): number =>
    Object.keys(plan.fill).length + (plan.address.kind === 'fill' ? 1 : 0);

/** Предупреждение о статусе банка; действующий или без статуса: null. */
export const bankStatusWarning = (bank: RqLookupBank): string | null => {
    if (bank.status === 'LIQUIDATED') return 'У банка отозвана лицензия или он ликвидирован';
    if (bank.status === 'LIQUIDATING') return 'Банк в стадии ликвидации';
    return null;
};

export interface RqBankPlan extends RqLookupPlan {
    warnings: string[];
}

/** Разбор найденного банка по полям окна банковских реквизитов. */
export const planBankFill = (bank: RqLookupBank, fields: readonly RqItem[], current: RqFieldValues): RqBankPlan => {
    const warning = bankStatusWarning(bank);
    return { ...planLookupFill(bankFieldValues(bank), fields, current), warnings: warning ? [warning] : [] };
};

/** Отложенный адрес: пишется в реквизит с этим ИНН, под другим он не нужен. */
export interface RqPendingAddress {
    inn: string;
    values: RqFieldValues;
}

/**
 * Какие замены ещё в силе: менеджер правил поле, пока висел список «было → станет».
 * Правку не перезаписываем, поля, ставшие равными ответу, выбрасываем.
 */
export const confirmedChanges = (changes: readonly RqLookupChange[], current: RqFieldValues): RqLookupChange[] =>
    changes.filter(
        change =>
            sameValue(change.code, current[change.code], change.current) &&
            !sameValue(change.code, current[change.code], change.next),
    );
