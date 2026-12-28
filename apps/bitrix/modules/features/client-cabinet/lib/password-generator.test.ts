import { describe, expect, it } from 'vitest';
import { passwordProblem } from './cabinet-texts';
import { generatePassword } from './password-generator';

const MANY = Array.from({ length: 500 }, generatePassword);

describe('generatePassword', () => {
    it('сервер примет любой: длина, буква и цифра', () => {
        expect(MANY.map(passwordProblem).filter(Boolean)).toEqual([]);
        expect(new Set(MANY.map((password) => password.length))).toEqual(
            new Set([14]),
        );
    });

    it('без похожих знаков и без повторов', () => {
        expect(MANY.join('')).not.toMatch(/[0O1lI\s]/);
        expect(new Set(MANY).size).toBe(MANY.length);
    });
});
