import { describe, expect, it } from 'vitest';
import { emailMark } from './email-mark';

const email = 'ivan@client.test';

describe('emailMark', () => {
    it('подтверждена или нет', () => {
        expect(emailMark({ email, emailVerified: true })).toEqual({
            label: 'почта подтверждена',
            tone: 'success',
        });
        expect(emailMark({ email, emailVerified: false })).toEqual({
            label: 'почта не подтверждена',
            tone: 'warning',
        });
    });

    it('сервер не сказал или почты нет — ничего', () => {
        expect(emailMark({ email })).toBeNull();
        expect(emailMark({ email: null, emailVerified: false })).toBeNull();
    });
});
