import { describe, expect, it } from 'vitest';
import {
    isCompleteTime,
    maskTimeInput,
    nextTimeDraft,
    parseTimeInput,
    typeTimeDigit,
} from '../time-input.util';

describe('typeTimeDigit — набор с учётом каретки', () => {
    it.each([
        // [черновик, начало, конец, цифра, новый текст, каретка]
        ['11:03', 3, 3, '4', '11:43', 4],
        ['11:03', 2, 2, '4', '11:43', 4],
        ['11:03', 1, 1, '2', '12:03', 3],
        ['11:03', 0, 0, '0', '01:03', 1],
        ['11:03', 4, 4, '9', '11:09', 5],
        ['1', 0, 0, '2', '2', 1],
    ] as const)(
        'перезапись «%s» [%i] + %s → «%s», каретка %i',
        (draft, start, end, digit, value, caret) => {
            expect(typeTimeDigit(draft, start, end, digit)).toEqual({
                value,
                caret,
            });
        },
    );

    it.each([
        ['19:00', 0, '2'],
        ['11:03', 3, '7'],
        ['11:03', 0, '9'],
    ] as const)(
        'перезапись в неверное время «%s» [%i] + %s — нажатие ничего не меняет',
        (draft, position, digit) => {
            expect(typeTimeDigit(draft, position, position, digit)).toBeNull();
        },
    );

    it.each([
        ['11:03', 3, 5, '4', '11:4', 4],
        ['11:03', 0, 2, '9', '09:03', 3],
        ['11:03', 1, 2, '5', '15:03', 3],
        ['11:03', 0, 5, '1', '1', 1],
        ['11:03', 0, 5, '9', '09:', 3],
    ] as const)(
        'выделение «%s» [%i–%i] + %s → «%s», каретка %i',
        (draft, start, end, digit, value, caret) => {
            expect(typeTimeDigit(draft, start, end, digit)).toEqual({
                value,
                caret,
            });
        },
    );

    it.each([
        ['', '1', '1', 1],
        ['1', '1', '11:', 3],
        ['11:', '0', '11:0', 4],
        ['11:0', '3', '11:03', 5],
        ['2', '4', '2', 1],
    ] as const)(
        'каретка в конце «%s» + %s → «%s», каретка %i',
        (draft, digit, value, caret) => {
            expect(
                typeTimeDigit(draft, draft.length, draft.length, digit),
            ).toEqual({ value, caret });
        },
    );
});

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
        ['24', '2'],
        ['29', '2'],
        ['2545', '2'],
        ['24:00', '2'],
    ])('24–29 не час — лишнее отбрасывается: «%s» → «%s»', (raw, expected) => {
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

    it.each(['', '1', '11', '11:', 'abc', ':', '24:00', '2545'])(
        'неполное «%s» → null',
        raw => {
            expect(parseTimeInput(raw)).toBeNull();
        },
    );
});
