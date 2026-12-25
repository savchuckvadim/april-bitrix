import { describe, expect, it } from 'vitest';
import type { EnrollResult } from '../../model';
import { enrollOutcomes, outcomesSummary } from './enroll-results.view';
import { enrollDraft } from './enroll.view';
import { enrolled, newcomer, personMember } from './person.fixture';

const ivan = enrollDraft(newcomer());
const anna = {
    ...ivan,
    key: 'bx:8',
    name: 'Белова Анна',
    email: 'anna@client.test',
};

const LINK = {
    url: 'https://cabinet.test/set-password/1',
    expiresAt: '2027-01-01T09:30:00.000Z',
    emailSent: false,
};

const done = (patch: Partial<EnrollResult> = {}): EnrollResult => ({
    email: 'ivan@client.test',
    ok: true,
    error: null,
    person: enrolled(),
    link: LINK,
    ...patch,
});

describe('enrollOutcomes', () => {
    it('ответ находится по почте, порядок и регистр не важны', () => {
        const outcomes = enrollOutcomes(
            [ivan, anna],
            [
                done({ email: 'Anna@client.test', ok: false, error: 'Занят' }),
                done(),
            ],
            'password',
        );
        expect(outcomes.map(item => [item.name, item.ok])).toEqual([
            ['Петров Иван', true],
            ['Белова Анна', false],
        ]);
        expect(outcomes[0]?.link?.value).toBe(LINK.url);
        expect(outcomes[1]?.text).toBe('Занят');
        expect(outcomesSummary(outcomes)).toBe('Заведено: 1 из 2');
    });

    it('сбой одного остальных не отменяет, нерусская причина — словами', () => {
        const [outcome] = enrollOutcomes(
            [ivan],
            [done({ ok: false, error: 'Unique constraint', link: null })],
            'password',
        );
        expect(outcome?.ok).toBe(false);
        expect(outcome?.text).toContain('Причину сервер не назвал');
    });

    it('ответа по человеку нет — так и пишем', () => {
        const [outcome] = enrollOutcomes([ivan], [], 'password');
        expect(outcome?.ok).toBe(false);
        expect(outcome?.text).toContain('Сервер не ответил по этому человеку');
    });

    it.each([
        ['password', { hasPassword: true }, 'пароль у учётки уже есть'],
        ['password', { hasPassword: false }, 'отправьте письмо действием'],
        ['confirm', { emailVerified: true }, 'почта уже подтверждена'],
        ['none', {}, 'Письмо не отправляли'],
    ] as const)('ссылки нет (%s, %o) — почему', (letter, member, text) => {
        const [outcome] = enrollOutcomes(
            [ivan],
            [
                done({
                    link: null,
                    person: enrolled({ member: personMember(member) }),
                }),
            ],
            letter,
        );
        expect(outcome?.ok).toBe(true);
        expect(outcome?.link).toBeNull();
        expect(outcome?.text).toContain(text);
    });
});
