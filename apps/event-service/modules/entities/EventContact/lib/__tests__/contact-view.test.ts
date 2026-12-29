import { describe, expect, it } from 'vitest';
import type {
    PBXContactFieldData,
    PBXContactStateItem,
} from '../../type/pbx-contact-type';
import {
    contactName,
    getContactOptions,
    getContactTraits,
} from '../contact-view';

const ANNA: PBXContactStateItem = {
    ID: 15,
    NAME: 'Анна',
    LAST_NAME: 'Смирнова',
    POST: 'Бухгалтер',
    PHONE: [
        { ID: '70', VALUE: '' },
        { ID: '71', VALUE: '+79001112233' },
    ],
    EMAIL: [{ ID: '72', VALUE: 'anna@example.com' }],
    fields: [],
};

describe('имя контакта', () => {
    it.each([
        ['имя и фамилия', ANNA, 'Анна Смирнова'],
        [
            'ФИО целиком в имени',
            { ...ANNA, NAME: 'Анна Смирнова ', LAST_NAME: null },
            'Анна Смирнова',
        ],
        ['без имени', { ...ANNA, NAME: '', LAST_NAME: null }, 'Контакт #15'],
    ])('%s', (_name, contact, expected) => {
        expect(contactName(contact)).toBe(expected);
    });
});

describe('список контактов', () => {
    it('справа должность, искать можно и по телефону с почтой', () => {
        expect(getContactOptions([ANNA])).toEqual([
            {
                value: '15',
                label: 'Анна Смирнова',
                hint: 'Бухгалтер',
                keywords: ['+79001112233', 'anna@example.com', '15'],
            },
        ]);
    });

    it('у тёзок без телефона и почты строки всё равно разные', () => {
        const namesake = { ID: 21, NAME: 'Анна', POST: '', fields: [] };
        const [first, second] = getContactOptions([
            namesake,
            { ...namesake, ID: 22 },
        ]);
        expect(first.label).toBe(second.label);
        expect(first.keywords).not.toEqual(second.keywords);
    });
});

describe('характеристики контакта', () => {
    const getField = (
        code: string,
        name: string,
        current: PBXContactFieldData['current'] | { name: string },
    ) => ({ field: { code, name }, current }) as PBXContactFieldData;

    it('только заполненные, название без отдела', () => {
        const fields = [
            getField('ork_is_lpr', 'ОРК Принятие решений', { name: 'ЛПР' }),
            getField('op_client_status', 'ОП Статус Клиента', null),
            getField('ork_needs', 'Потребности контакта', 'Обучение'),
        ];
        expect(getContactTraits(fields)).toEqual([
            { code: 'ork_is_lpr', name: 'Принятие решений', value: 'ЛПР' },
            {
                code: 'ork_needs',
                name: 'Потребности контакта',
                value: 'Обучение',
            },
        ]);
    });

    it('отметка не повторяет своё же название', () => {
        const mark = getField('contact_client_status', 'Пользователь', {
            name: 'Пользователь',
        });
        expect(getContactTraits([mark])[0].value).toBe('да');
    });
});
