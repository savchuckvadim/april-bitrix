import { describe, expect, it } from 'vitest';
import {
    CONTACT_ORIGIN_VIEW,
    TRAIT_NONE_VALUE,
    emailHref,
    extraCountLabel,
    multiTypeLabel,
    phoneHref,
    selectValueToTrait,
    traitSelectOptions,
    traitToSelectValue,
} from '../contact-view.util';
import { appendBlankValue, removeValueAt, replaceValueAt } from '../multi-value.util';
import { toTraitFields } from '../contact-traits.util';
import { PORTAL_CONTACT_FIELDS } from './fixtures';

describe('источник контакта', () => {
    it('у каждого источника своя подпись и подсказка', () => {
        expect(CONTACT_ORIGIN_VIEW.deal.label).toBe('Сделка');
        expect(CONTACT_ORIGIN_VIEW.company.label).toBe('Компания');
        expect(CONTACT_ORIGIN_VIEW.both.label).toBe('Сделка и компания');
        for (const view of Object.values(CONTACT_ORIGIN_VIEW)) {
            expect(view.hint.length).toBeGreaterThan(0);
        }
    });
});

describe('ссылки и подписи', () => {
    it('tel: без разделителей, mailto: без пробелов по краям', () => {
        expect(phoneHref(' +7 (900) 000-00-00 ')).toBe('tel:+79000000000');
        expect(emailHref(' a@b.ru ')).toBe('mailto:a@b.ru');
    });

    it('подпись подтипа: известный по-русски, незнакомый как есть', () => {
        expect(multiTypeLabel('phone', 'MOBILE')).toBe('Мобильный');
        expect(multiTypeLabel('email', 'HOME')).toBe('Личная');
        expect(multiTypeLabel('phone', 'FAX')).toBe('FAX');
    });

    it('«+N» только когда записей больше одной', () => {
        expect(extraCountLabel(0)).toBeNull();
        expect(extraCountLabel(1)).toBeNull();
        expect(extraCountLabel(3)).toBe('+2');
    });
});

describe('селект признака', () => {
    const lpr = toTraitFields(PORTAL_CONTACT_FIELDS).find(field => field.code === 'ork_is_lpr')!;

    it('первым идёт «Не задано», затем значения портала', () => {
        const options = traitSelectOptions(lpr);
        expect(options[0]).toEqual({ value: TRAIT_NONE_VALUE, label: 'Не задано' });
        expect(options.slice(1).map(option => option.value)).toEqual(['none', 'advice', 'lpr']);
    });

    it('пустое значение и «Не задано» переводятся друг в друга', () => {
        expect(traitToSelectValue('')).toBe(TRAIT_NONE_VALUE);
        expect(traitToSelectValue(undefined)).toBe(TRAIT_NONE_VALUE);
        expect(traitToSelectValue('lpr')).toBe('lpr');
        expect(selectValueToTrait(TRAIT_NONE_VALUE)).toBe('');
        expect(selectValueToTrait('lpr')).toBe('lpr');
    });
});

describe('правка списка записей', () => {
    const list = [
        { id: '1', value: 'a', type: 'WORK' },
        { id: '2', value: 'b', type: 'WORK' },
    ];

    it('замена, удаление и добавление не меняют исходный список', () => {
        expect(replaceValueAt(list, 1, { id: '2', value: 'x', type: 'HOME' })).toEqual([
            list[0],
            { id: '2', value: 'x', type: 'HOME' },
        ]);
        expect(removeValueAt(list, 0)).toEqual([list[1]]);
        expect(appendBlankValue(list)).toHaveLength(3);
        expect(appendBlankValue(list)[2]).toEqual({ id: null, value: '', type: 'WORK' });
        expect(list).toHaveLength(2);
        expect(list[1]?.value).toBe('b');
    });
});
