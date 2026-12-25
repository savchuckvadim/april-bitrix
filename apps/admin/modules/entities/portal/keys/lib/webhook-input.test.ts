import { describe, expect, it } from 'vitest';
import { WEBHOOK_INPUT_ERROR as ERROR } from '../consts/webhook-key.const';
import { parseWebhookInput } from './webhook-input';

const DOMAIN = 'client.bitrix24.ru';

describe('parseWebhookInput', () => {
    it.each([
        ['https://client.bitrix24.ru/rest/1/abc123/', 'полный адрес'],
        ['  https://CLIENT.bitrix24.ru/rest/1/abc123  ', 'пробелы и регистр'],
        ['rest/1/abc123', 'сам путь'],
        ['/rest/1/abc123/', 'путь со слешами'],
    ])('%s — %s', input => {
        expect(parseWebhookInput(input, DOMAIN)).toEqual({
            ok: true,
            key: 'rest/1/abc123',
        });
    });

    it('домен портала неизвестен — адрес не сверяется', () => {
        expect(
            parseWebhookInput('https://other.bitrix24.ru/rest/5/xyz/', null),
        ).toEqual({ ok: true, key: 'rest/5/xyz' });
    });

    it('пусто', () => {
        expect(parseWebhookInput('   ', DOMAIN)).toEqual({
            ok: false,
            error: ERROR.empty,
        });
    });

    it('чужой портал — называет оба', () => {
        expect(
            parseWebhookInput('https://other.bitrix24.ru/rest/1/abc/', DOMAIN),
        ).toEqual({
            ok: false,
            error: ERROR.otherPortal('other.bitrix24.ru', DOMAIN),
        });
    });

    it.each([
        'https://client.bitrix24.ru/',
        'https://client.bitrix24.ru/rest/1/',
        'rest/имя/abc',
        'rest/1/abc-123',
        'https://',
        'просто текст',
    ])('не вебхук: %s', input => {
        expect(parseWebhookInput(input, DOMAIN)).toEqual({
            ok: false,
            error: ERROR.format,
        });
    });
});
