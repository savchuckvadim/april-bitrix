import { describe, expect, it } from 'vitest';
import type { IssuedLink, TelegramLink } from '../../model';
import {
    expiresText,
    letterLinkView,
    telegramLinkView,
} from './issued-link.view';

const link = (patch: Partial<IssuedLink> = {}): IssuedLink => ({
    url: 'https://cabinet.test/set-password/1',
    expiresAt: '2027-01-01T09:30:00.000Z',
    emailSent: true,
    ...patch,
});

const telegram = (patch: Partial<TelegramLink> = {}): TelegramLink => ({
    url: 'https://t.me/bot?start=abc',
    code: 'abc',
    expiresAt: '2027-01-01T09:30:00.000Z',
    botUsername: 'bot',
    ...patch,
});

describe('ссылка из письма', () => {
    it('письмо ушло', () => {
        const view = letterLinkView('password', link());
        expect(view.title).toBe('Ссылка для пароля');
        expect(view.note).toBe('Письмо со ссылкой отправлено.');
        expect(view.isWarning).toBe(false);
        expect(view.value).toBe('https://cabinet.test/set-password/1');
    });

    it('письмо не ушло — передать ссылку самому', () => {
        const view = letterLinkView('confirm', link({ emailSent: false }));
        expect(view.title).toBe('Ссылка для подтверждения почты');
        expect(view.note).toContain('Письмо не ушло');
        expect(view.isWarning).toBe(true);
    });

    it('письмо и не просили — это не предупреждение', () => {
        const view = letterLinkView('none', link({ emailSent: false }));
        expect(view.note).toContain('Письмо не отправляли');
        expect(view.isWarning).toBe(false);
    });
});

describe('ссылка для Telegram', () => {
    it('ссылка есть', () => {
        const view = telegramLinkView(telegram());
        expect(view.value).toBe('https://t.me/bot?start=abc');
        expect(view.isWarning).toBe(false);
    });

    it('имя бота не настроено — команда с кодом', () => {
        const view = telegramLinkView(
            telegram({ url: null, botUsername: null }),
        );
        expect(view.title).toBe('Команда для Telegram');
        expect(view.value).toBe('/start abc');
        expect(view.isWarning).toBe(true);
    });
});

describe('expiresText', () => {
    it('дата по-русски; мусор — null', () => {
        expect(expiresText('2027-01-15T09:30:00.000Z')).toContain(
            'января 2027',
        );
        expect(expiresText('скоро')).toBeNull();
    });
});
