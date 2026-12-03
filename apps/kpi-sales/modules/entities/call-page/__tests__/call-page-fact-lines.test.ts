import { describe, expect, it } from 'vitest';
import { factLinesOf, type CallPageFactDto } from '..';

const fact = (patch: Partial<CallPageFactDto> = {}): CallPageFactDto => ({
    label: 'Чек-лист 5К',
    value: 'выполнен\nКлиент назван',
    tone: 'good',
    ...patch,
});

describe('factLinesOf — строки значения со своим тоном', () => {
    it('нет поля (старый сервер) — пусто, рисуется значение целиком', () => {
        expect(factLinesOf(fact())).toEqual([]);
    });

    it('null и пустой список — тоже пусто', () => {
        expect(factLinesOf(fact({ lines: null }))).toEqual([]);
        expect(factLinesOf(fact({ lines: [] }))).toEqual([]);
    });

    it('строки приходят как есть, по порядку и со своими тонами', () => {
        const lines: NonNullable<CallPageFactDto['lines']> = [
            { text: 'выполнен', tone: 'good' },
            { text: 'Клиент назван', tone: 'good' },
            { text: 'ИТОГ: 5 из 5', tone: 'neutral' },
        ];
        expect(factLinesOf(fact({ lines }))).toEqual(lines);
    });
});
