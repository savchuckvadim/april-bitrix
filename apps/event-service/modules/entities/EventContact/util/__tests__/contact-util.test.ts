import { describe, expect, it } from 'vitest';
import { EV_CONTACT_PROP } from '../../type/event-contact-type';
import { normalizePhone, validateInput } from '../contact-util';

const { PHONE, EMAIL } = EV_CONTACT_PROP;

describe('normalizePhone', () => {
    it.each([
        ['+7 900 000-00-00', '+79000000000'],
        ['8 (900) 000 00 00', '89000000000'],
    ])('%s → %s', (typed, clean) => {
        expect(normalizePhone(typed)).toBe(clean);
    });
});

describe('validateInput', () => {
    it.each([
        ['телефон с пробелами и скобками', '8 (900) 000-00-00', PHONE],
        ['почта со случайным пробелом', ' anna@example.com ', EMAIL],
    ])('%s принимается', (_name, value, prop) => {
        expect(validateInput(value, prop)).toBe('');
    });

    it.each([
        ['слово вместо телефона', 'телефон', PHONE, 'Некорректный телефон'],
        ['почта без домена', 'anna@example', EMAIL, 'Некорректный email'],
    ])('%s не проходит', (_name, value, prop, text) => {
        expect(validateInput(value, prop)).toBe(text);
    });
});
