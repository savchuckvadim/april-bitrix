import { describe, expect, it } from 'vitest';
import { checkNewPassword, EMPTY_PASSWORD } from './new-password';

const draft = (password: string, repeat: string) => ({
    password,
    repeat,
    generated: false,
});

describe('checkNewPassword', () => {
    it('пустая форма: ошибок нет, сохранять нельзя', () => {
        expect(checkNewPassword(EMPTY_PASSWORD)).toEqual({
            passwordError: null,
            repeatError: null,
            ready: false,
        });
    });

    it('слабый пароль — причина под полем, даже если повтор совпал', () => {
        expect(checkNewPassword(draft('коротк', 'коротк'))).toMatchObject({
            passwordError: 'Пароль — не короче 8 символов',
            ready: false,
        });
    });

    it('повтор не совпал', () => {
        expect(checkNewPassword(draft('Пароль2026', 'Пароль'))).toEqual({
            passwordError: null,
            repeatError: 'Пароли не совпадают',
            ready: false,
        });
    });

    it('повтор ещё не ввели — без ошибки, но сохранять рано', () => {
        expect(checkNewPassword(draft('Пароль2026', ''))).toEqual({
            passwordError: null,
            repeatError: null,
            ready: false,
        });
    });

    it('всё верно', () => {
        expect(checkNewPassword(draft('Пароль2026', 'Пароль2026')).ready).toBe(true);
    });
});
