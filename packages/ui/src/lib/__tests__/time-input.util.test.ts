import { describe, expect, it } from 'vitest';
import {
    isCompleteTime,
    maskTimeInput,
    nextTimeDraft,
    parseTimeInput,
} from '../time-input.util';

describe('maskTimeInput — маска при наборе', () => {
    it.each([
        ['', ''],
        ['1', '1'],
        ['11', '11:'],
        ['110', '11:0'],
        ['1103', '11:03'],
        ['11030', '11:03'],
        ['0', '0'],
        ['00', '00:'],
        ['2', '2'],
        ['23', '23:'],
        ['2359', '23:59'],
    ])('цифры подряд: «%s» → «%s»', (raw, expected) => {
        expect(maskTimeInput(raw)).toBe(expected);
    });

    it.each([
        ['3', '03:'],
        ['9', '09:'],
        ['93', '09:3'],
        ['930', '09:30'],
    ])('первая цифра 3–9 — сразу час: «%s» → «%s»', (raw, expected) => {
        expect(maskTimeInput(raw)).toBe(expected);
    });

    it.each([
        ['24', '02:4'],
        ['2545', '02:54'],
    ])('две цифры больше 23 — час из первой: «%s» → «%s»', (raw, expected) => {
        expect(maskTimeInput(raw)).toBe(expected);
    });

    it.each([
        ['117', '11:07'],
        ['11:7', '11:07'],
        ['11:6', '11:06'],
    ])(
        'первая цифра минут 6–9 — сразу минуты: «%s» → «%s»',
        (raw, expected) => {
            expect(maskTimeInput(raw)).toBe(expected);
        },
    );

    it.each([
        ['11:03', '11:03'],
        ['11.03', '11:03'],
        ['11,03', '11:03'],
        ['11 03', '11:03'],
        ['11-03', '11:03'],
        ['11:3', '11:3'],
        ['1:', '01:'],
        ['1:30', '01:30'],
        ['11::', '11:'],
        ['11:30:00', '11:30'],
        [' 11 : 03 ', '11:03'],
    ])('разделители и вставка: «%s» → «%s»', (raw, expected) => {
        expect(maskTimeInput(raw)).toBe(expected);
    });

    it.each([
        ['abc', ''],
        ['1a1b0c3', '11:03'],
        ['::11', '11:'],
    ])('посторонние символы выбрасываются: «%s» → «%s»', (raw, expected) => {
        expect(maskTimeInput(raw)).toBe(expected);
    });
});

describe('nextTimeDraft — набор и стирание', () => {
    it('набор идёт через маску', () => {
        expect(nextTimeDraft('1', '11', false)).toBe('11:');
        expect(nextTimeDraft('11:', '11:0', false)).toBe('11:0');
        expect(nextTimeDraft('11:0', '11:03', false)).toBe('11:03');
    });

    it('набор поверх выделенного значения заменяет его', () => {
        expect(nextTimeDraft('10:00', '9', false)).toBe('09:');
    });

    it('Backspace по двоеточию стирает его вместе с цифрой часа', () => {
        expect(nextTimeDraft('11:', '11', true)).toBe('1');
        expect(nextTimeDraft('09:', '09', true)).toBe('0');
    });

    it('обычное стирание не дописывает двоеточие обратно', () => {
        expect(nextTimeDraft('11:03', '11:0', true)).toBe('11:0');
        expect(nextTimeDraft('11:0', '11:', true)).toBe('11:');
        expect(nextTimeDraft('1', '', true)).toBe('');
    });

    it('стирание из середины оставляет только цифры и двоеточие', () => {
        expect(nextTimeDraft('11:03', '1:03', true)).toBe('1:03');
    });
});

describe('isCompleteTime', () => {
    it.each([
        ['11:03', true],
        ['00:00', true],
        ['11:3', false],
        ['11:', false],
        ['1', false],
        ['', false],
    ])('«%s» → %s', (draft, expected) => {
        expect(isCompleteTime(draft)).toBe(expected);
    });
});

describe('parseTimeInput — окончательный разбор', () => {
    it.each([
        ['11:03', '11:03'],
        ['1103', '11:03'],
        ['11.03', '11:03'],
        ['11,03', '11:03'],
        ['11 03', '11:03'],
        ['11-03', '11:03'],
        ['11:3', '11:03'],
        ['9:5', '09:05'],
        ['930', '09:30'],
        ['0:0', '00:00'],
        ['23:59', '23:59'],
        ['11:7', '11:07'],
    ])('«%s» → «%s»', (raw, expected) => {
        expect(parseTimeInput(raw)).toBe(expected);
    });

    it.each(['', '1', '11', '11:', 'abc', ':'])('неполное «%s» → null', raw => {
        expect(parseTimeInput(raw)).toBeNull();
    });
});
