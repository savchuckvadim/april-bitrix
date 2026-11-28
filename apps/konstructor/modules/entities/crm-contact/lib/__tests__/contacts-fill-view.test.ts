import { describe, expect, it } from 'vitest';
import type { ContactsFillStats } from '@workspace/crm-contacts';
import {
    contactsCountText,
    contactsGapParts,
    contactsSourceParts,
    hiddenContactsText,
} from '../contacts-fill-view.util';

const fill = (over: Partial<ContactsFillStats> = {}): ContactsFillStats => ({
    total: 0,
    onlyDeal: 0,
    onlyCompany: 0,
    both: 0,
    inDeal: 0,
    inCompany: 0,
    withoutPhone: 0,
    withoutPost: 0,
    ...over,
});

describe('contactsCountText', () => {
    it('склоняет по числу', () => {
        expect(contactsCountText(1)).toBe('1 контакт');
        expect(contactsCountText(3)).toBe('3 контакта');
        expect(contactsCountText(5)).toBe('5 контактов');
        expect(contactsCountText(0)).toBe('0 контактов');
    });
});

describe('contactsSourceParts', () => {
    it('сделка и компания; «в обоих» только когда такие есть', () => {
        expect(contactsSourceParts(fill({ inDeal: 4, inCompany: 6, both: 3 }))).toEqual([
            'в сделке 4',
            'в компании 6',
            'в обоих местах 3',
        ]);
        expect(contactsSourceParts(fill({ inDeal: 2, inCompany: 0 }))).toEqual(['в сделке 2', 'в компании 0']);
    });
});

describe('contactsGapParts', () => {
    it('называет пробелы по телефону и должности', () => {
        expect(contactsGapParts(fill({ withoutPhone: 2, withoutPost: 3 }))).toEqual([
            'без телефона 2',
            'без должности 3',
        ]);
    });

    it('всё заполнено: пробелов нет', () => {
        expect(contactsGapParts(fill())).toEqual([]);
    });
});

describe('hiddenContactsText', () => {
    it('скрытые права контакты называются, ноль молчит', () => {
        expect(hiddenContactsText(2)).toBe('2 контакта скрыто правами Битрикса, в список и отчёт не попадает');
        expect(hiddenContactsText(0)).toBeNull();
    });
});
