import { describe, expect, it } from 'vitest';
import {
    contactScopeKey,
    errorText,
    firstFormError,
    hasContactScope,
    hiddenContactsCount,
    isSameContactScope,
    originOfNewContact,
} from '../crm-contact-scope.util';

describe('область сбора контактов', () => {
    it('нужна хотя бы сделка или компания', () => {
        expect(hasContactScope({ dealId: 5, companyId: null })).toBe(true);
        expect(hasContactScope({ dealId: null, companyId: 7 })).toBe(true);
        expect(hasContactScope({ dealId: null, companyId: null })).toBe(false);
    });

    it('та же пара — тот же ключ и то же сравнение', () => {
        const a = { dealId: 5, companyId: 7 };
        expect(isSameContactScope(a, { dealId: 5, companyId: 7 })).toBe(true);
        expect(isSameContactScope(a, { dealId: 5, companyId: null })).toBe(false);
        expect(isSameContactScope(null, a)).toBe(false);
        expect(contactScopeKey(a)).toBe('5:7');
        expect(contactScopeKey({ dealId: null, companyId: 7 })).toBe('0:7');
    });
});

describe('originOfNewContact', () => {
    it('создан с компанией и привязан к сделке: оба места', () => {
        expect(originOfNewContact({ dealId: 5, companyId: 7 }, true)).toBe('both');
    });

    it('привязка к сделке не удалась: только компания', () => {
        expect(originOfNewContact({ dealId: 5, companyId: 7 }, false)).toBe('company');
    });

    it('у сделки нет компании: только сделка', () => {
        expect(originOfNewContact({ dealId: 5, companyId: null }, true)).toBe('deal');
    });

    it('сделки нет: контакт только компании', () => {
        expect(originOfNewContact({ dealId: null, companyId: 7 }, false)).toBe('company');
    });
});

describe('мелкие помощники', () => {
    it('первая ошибка формы', () => {
        expect(firstFormError({ name: null, phones: 'Нет телефона', emails: 'Плохая почта' })).toBe('Нет телефона');
        expect(firstFormError({ name: null, phones: null, emails: null })).toBeNull();
    });

    it('скрытые контакты: привязано больше, чем прочитано', () => {
        expect(hiddenContactsCount(10, 7)).toBe(3);
        expect(hiddenContactsCount(5, 5)).toBe(0);
        expect(hiddenContactsCount(3, 5)).toBe(0);
    });

    it('текст ошибки берётся из исключения, иначе запасной', () => {
        expect(errorText(new Error('сеть'), 'запас')).toBe('сеть');
        expect(errorText('не ошибка', 'запас')).toBe('запас');
        expect(errorText(new Error(''), 'запас')).toBe('запас');
    });
});
