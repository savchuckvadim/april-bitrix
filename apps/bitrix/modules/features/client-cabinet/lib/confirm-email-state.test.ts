import { describe, expect, it } from 'vitest';
import { CONFIRM_EMAIL_TEXT } from './cabinet-texts';
import { confirmEmailState, confirmErrorText } from './confirm-email-state';

const VALID = { valid: true, emailMasked: 'i***@client.ru' };
const INVALID = { valid: false, emailMasked: null };

describe('confirmEmailState', () => {
    it('ссылку ещё проверяют', () => {
        expect(
            confirmEmailState({ loading: true, link: null, confirmed: false }),
        ).toEqual({ kind: 'loading' });
    });

    it('годна — показать почту и кнопку', () => {
        expect(
            confirmEmailState({
                loading: false,
                link: VALID,
                confirmed: false,
            }),
        ).toEqual({ kind: 'ready', emailMasked: 'i***@client.ru' });
    });

    it('не годна', () => {
        expect(
            confirmEmailState({
                loading: false,
                link: INVALID,
                confirmed: false,
            }),
        ).toEqual({ kind: 'invalid' });
    });

    it('сервер не ответил — это не «ссылка устарела»', () => {
        expect(
            confirmEmailState({ loading: false, link: null, confirmed: false }),
        ).toEqual({ kind: 'failed' });
    });

    it('подтверждена — что бы ни ответила погасшая ссылка', () => {
        expect(
            confirmEmailState({ loading: false, link: VALID, confirmed: true }),
        ).toEqual({ kind: 'confirmed' });
        expect(
            confirmEmailState({
                loading: false,
                link: INVALID,
                confirmed: true,
            }),
        ).toEqual({ kind: 'confirmed' });
    });
});

describe('confirmErrorText', () => {
    it('ошибки нет', () => {
        expect(confirmErrorText(null)).toBeNull();
    });

    it('понятную причину сервера показываем как есть', () => {
        expect(confirmErrorText('Почта изменилась — попросите новую')).toBe(
            'Почта изменилась — попросите новую',
        );
    });

    it.each(['Validation failed', 'Ошибка запроса (500)', 'Failed to fetch'])(
        '«%s» — своими словами',
        error => {
            expect(confirmErrorText(error)).toBe(
                CONFIRM_EMAIL_TEXT.confirmFailed,
            );
        },
    );
});
