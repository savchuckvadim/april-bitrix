import { describe, expect, it } from 'vitest';
import type { MailForm, MailSettingsStatus } from '../../model';
import {
    isMailFormDirty,
    isMailPasswordMissing,
    mailFormFromStatus,
    mailPasswordRule,
    mailPayload,
    validateMailForm,
} from './mail-form';
import { mailStatusFixture } from './mail-status.fixture';

const status: MailSettingsStatus = mailStatusFixture();
const form = (patch: Partial<MailForm> = {}): MailForm => ({
    ...mailFormFromStatus(status),
    ...patch,
});

describe('mailFormFromStatus', () => {
    it('порт по умолчанию 465, отправитель как ящик — пустое поле', () => {
        const filled = mailFormFromStatus(mailStatusFixture({ port: null }));
        expect(filled.port).toBe('465');
        expect(filled.from).toBe('');
        expect(filled.password).toBe('');
    });
});

describe('правило пароля', () => {
    it('тот же сервер и ящик — пароль можно не вводить', () => {
        expect(mailPasswordRule(form({ port: '587' }), status)).toBe('keep');
        expect(isMailPasswordMissing(form(), status)).toBe(false);
    });

    it('сменили сервер или ящик — пароль заново', () => {
        expect(mailPasswordRule(form({ host: 'smtp.mail.ru' }), status)).toBe('again');
        expect(mailPasswordRule(form({ login: 'b@example.ru' }), status)).toBe('again');
        expect(isMailPasswordMissing(form({ host: 'smtp.mail.ru' }), status)).toBe(true);
    });

    it('настройки не из админки — пароль обязателен', () => {
        expect(mailPasswordRule(form(), mailStatusFixture({ source: 'env' }))).toBe('needed');
    });
});

describe('validateMailForm', () => {
    it('принимает заполненную форму', () => {
        expect(validateMailForm(form())).toEqual({});
    });

    it.each(['https://smtp.ru', 'smtp.ru:465', 'smtp ru', ''])('сервер «%s» — ошибка', (host) => {
        expect(validateMailForm(form({ host })).host).toBeDefined();
    });

    it.each(['0', '65536', '4.5', 'abc', ''])('порт «%s» — ошибка', (port) => {
        expect(validateMailForm(form({ port })).port).toBeDefined();
    });

    it('ящик и отправитель — адреса почты', () => {
        const errors = validateMailForm(form({ login: 'box', from: 'кто-то' }));
        expect(errors.login).toBeDefined();
        expect(errors.from).toBeDefined();
    });
});

describe('mailPayload', () => {
    it('пустые пароль и отправитель — null', () => {
        expect(mailPayload(form({ host: ' smtp.yandex.ru ' }))).toEqual({
            host: 'smtp.yandex.ru',
            port: 465,
            login: 'a@example.ru',
            password: null,
            from: null,
        });
    });
});

describe('isMailFormDirty', () => {
    it('видит правки, включая введённый пароль', () => {
        expect(isMailFormDirty(form(), status)).toBe(false);
        expect(isMailFormDirty(form({ password: 'x' }), status)).toBe(true);
    });
});
