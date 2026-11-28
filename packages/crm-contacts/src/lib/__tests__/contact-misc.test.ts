import { describe, expect, it } from 'vitest';
import { contactsFillStats } from '../contact-fill.util';
import { CONTACT_CARDS_LIMIT, pickContactsLayout } from '../contact-layout.util';
import { contactDisplayName, contactFullName, contactInitials } from '../contact-name.util';
import { CONTACT_BASE_SELECT, contactSelect, toCrmContact } from '../contact-map.util';
import {
    CREATE_CONTACT_RULES,
    EDIT_CONTACT_RULES,
    hasFormErrors,
    isValidEmail,
    isValidPhone,
    normalizePhone,
    validateContactDraft,
} from '../contact-validate.util';
import { blankContactDraft } from '../contact-draft.util';
import { toTraitFields } from '../contact-traits.util';
import { crmContact, PORTAL_CONTACT_FIELDS } from './fixtures';

const traitFields = toTraitFields(PORTAL_CONTACT_FIELDS);

describe('pickContactsLayout', () => {
    it('до пяти контактов карточками, больше таблицей', () => {
        expect(CONTACT_CARDS_LIMIT).toBe(5);
        expect(pickContactsLayout(0)).toBe('cards');
        expect(pickContactsLayout(1)).toBe('cards');
        expect(pickContactsLayout(5)).toBe('cards');
        expect(pickContactsLayout(6)).toBe('table');
        expect(pickContactsLayout(120)).toBe('table');
    });

    it('порог можно сменить', () => {
        expect(pickContactsLayout(3, 2)).toBe('table');
    });
});

describe('contactsFillStats', () => {
    it('считает источники, пробелы в телефоне и должности', () => {
        const stats = contactsFillStats([
            crmContact({ id: 1, origin: 'deal' }),
            crmContact({ id: 2, origin: 'company', phones: [], post: '' }),
            crmContact({ id: 3, origin: 'both', phones: [{ id: null, value: '  ', type: '' }], post: '  ' }),
            crmContact({ id: 4, origin: 'company' }),
        ]);
        expect(stats).toEqual({
            total: 4,
            onlyDeal: 1,
            onlyCompany: 2,
            both: 1,
            inDeal: 2,
            inCompany: 3,
            withoutPhone: 2,
            withoutPost: 2,
        });
    });

    it('пустой список: все нули', () => {
        const stats = contactsFillStats([]);
        expect(Object.values(stats).every(value => value === 0)).toBe(true);
    });
});

describe('имя контакта', () => {
    it('фамилия, имя, отчество без пустых частей', () => {
        expect(contactFullName({ lastName: 'Иванов', name: 'Иван', secondName: 'Петрович' })).toBe(
            'Иванов Иван Петрович',
        );
        expect(contactFullName({ lastName: '', name: ' Иван ', secondName: '' })).toBe('Иван');
    });

    it('безымянный контакт показывается по номеру', () => {
        expect(contactDisplayName(crmContact({ id: 42, lastName: '', name: '' }))).toBe('Контакт 42');
    });

    it('инициалы: две буквы, для безымянного знак вопроса', () => {
        expect(contactInitials(crmContact({ lastName: 'иванов', name: 'Иван' }))).toBe('ИИ');
        expect(contactInitials(crmContact({ lastName: '', name: 'Мария', secondName: '' }))).toBe('М');
        expect(contactInitials(crmContact({ lastName: '', name: '' }))).toBe('?');
    });
});

describe('toCrmContact / contactSelect', () => {
    it('сырой контакт Битрикса в контакт экрана: мультиполя с ID, признаки по слепку', () => {
        const contact = toCrmContact(
            {
                ID: '501',
                NAME: 'Анна',
                LAST_NAME: 'Сидорова',
                POST: null as unknown as string,
                PHONE: [{ ID: '1', VALUE: '+79000000000', VALUE_TYPE: 'WORK' }],
                EMAIL: [],
                // признаки приходят в сырой строке под ключами из слепка
                ...({ UF_CRM_ORK_LPR: '103' } as Record<string, string>),
            },
            traitFields,
            'both',
        );
        expect(contact).toEqual({
            id: 501,
            lastName: 'Сидорова',
            name: 'Анна',
            secondName: '',
            post: '',
            comments: '',
            phones: [{ id: '1', value: '+79000000000', type: 'WORK' }],
            emails: [],
            traits: { ork_is_lpr: 'lpr', ork_is_most_user: '', ork_contact_garant: '' },
            origin: 'both',
        });
    });

    it('в select идут базовые поля и ключи признаков', () => {
        expect(contactSelect(traitFields)).toEqual([
            ...CONTACT_BASE_SELECT,
            'UF_CRM_ORK_LPR',
            'UF_CRM_ORK_MOST',
            'UF_CRM_ORK_GARANT',
        ]);
        expect(contactSelect([])).toEqual([...CONTACT_BASE_SELECT]);
    });
});

describe('валидация', () => {
    it('нормализация телефона убирает разделители', () => {
        expect(normalizePhone('+7 (900) 000-00-00')).toBe('+79000000000');
        expect(normalizePhone('8.900.000.00.00')).toBe('89000000000');
    });

    it('телефон и почта', () => {
        expect(isValidPhone('+7 900 000-00-00')).toBe(true);
        expect(isValidPhone('abc')).toBe(false);
        expect(isValidPhone('0123')).toBe(false);
        expect(isValidEmail('a@b.ru')).toBe(true);
        expect(isValidEmail('a@b')).toBe(false);
        expect(isValidEmail('a b@c.ru')).toBe(false);
    });

    it('создание: нужны имя (или фамилия) и телефон', () => {
        const blank = blankContactDraft(traitFields);
        const errors = validateContactDraft(blank, CREATE_CONTACT_RULES);
        expect(errors).toEqual({
            name: 'Напишите имя или фамилию контакта',
            phones: 'Напишите телефон контакта',
            emails: null,
        });
        expect(hasFormErrors(errors)).toBe(true);

        const ok = validateContactDraft(
            {
                ...blank,
                lastName: 'Иванов',
                phones: [{ id: null, value: '+7 900 000-00-00', type: 'WORK' }],
            },
            CREATE_CONTACT_RULES,
        );
        expect(hasFormErrors(ok)).toBe(false);
    });

    it('правка: телефон может быть пуст, но заполненный проверяется', () => {
        const draft = { ...blankContactDraft(traitFields), name: 'Иван' };
        expect(hasFormErrors(validateContactDraft(draft, EDIT_CONTACT_RULES))).toBe(false);
        const wrong = validateContactDraft(
            { ...draft, phones: [{ id: null, value: 'не номер', type: 'WORK' }] },
            EDIT_CONTACT_RULES,
        );
        expect(wrong.phones).toBe('Некорректный телефон');
    });

    it('кривая почта ошибка, пустая нет', () => {
        const draft = { ...blankContactDraft(traitFields), name: 'Иван' };
        const wrong = validateContactDraft(
            { ...draft, emails: [{ id: null, value: 'без-собаки', type: 'WORK' }] },
            EDIT_CONTACT_RULES,
        );
        expect(wrong.emails).toBe('Некорректный email');
        expect(validateContactDraft(draft, EDIT_CONTACT_RULES).emails).toBeNull();
    });
});
