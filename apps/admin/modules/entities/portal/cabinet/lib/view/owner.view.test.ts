import { describe, expect, it } from 'vitest';
import type { CabinetMember } from '../../model';
import { accountMarks, ownerLetterKind, transferOptions } from './owner.view';

const member = (patch: Partial<CabinetMember> = {}): CabinetMember => ({
    id: 'm-1',
    userId: 1,
    email: 'ivan@client.test',
    firstName: 'Иван',
    lastName: 'Петров',
    role: 'owner',
    bitrixUserId: null,
    revoked: false,
    hasPassword: true,
    emailVerified: true,
    createdAt: null,
    ...patch,
});

describe('ownerLetterKind', () => {
    it('пароля нет — ссылка на пароль, что бы ни было с почтой', () => {
        expect(ownerLetterKind(member({ hasPassword: false }))).toBe(
            'password',
        );
        expect(
            ownerLetterKind(
                member({ hasPassword: false, emailVerified: undefined }),
            ),
        ).toBe('password');
    });

    it('пароль есть, почта не подтверждена — ссылка для почты', () => {
        expect(ownerLetterKind(member({ emailVerified: false }))).toBe(
            'confirm',
        );
    });

    it('всё готово, сервер не сказал или почты нет — отправлять нечего', () => {
        expect(ownerLetterKind(member())).toBeNull();
        expect(
            ownerLetterKind(member({ emailVerified: undefined })),
        ).toBeNull();
        expect(
            ownerLetterKind(member({ email: null, hasPassword: false })),
        ).toBeNull();
    });
});

describe('accountMarks', () => {
    const labels = (patch: Partial<CabinetMember>) =>
        accountMarks(member(patch)).map(({ label }) => label);

    it('почта — всегда, пароль — только когда его нет', () => {
        expect(labels({})).toEqual(['почта подтверждена']);
        expect(labels({ emailVerified: false, hasPassword: false })).toEqual([
            'почта не подтверждена',
            'пароль не задан',
        ]);
    });

    it('о почте сервер не сказал — молчим', () => {
        expect(labels({ emailVerified: undefined })).toEqual([]);
    });
});

describe('transferOptions', () => {
    it('без нынешнего владельца и снятых доступов, вместе с заявками', () => {
        expect(
            transferOptions([
                member(),
                member({ id: 'm-2', role: 'director' }),
                member({
                    id: 'm-3',
                    role: 'pending',
                    firstName: '',
                    lastName: '',
                }),
                member({ id: 'm-4', role: 'member', revoked: true }),
            ]),
        ).toEqual([
            {
                value: 'm-2',
                label: 'Петров Иван',
                hint: 'директор',
                keywords: ['ivan@client.test'],
            },
            {
                value: 'm-3',
                label: 'ivan@client.test',
                hint: 'заявка',
                keywords: ['ivan@client.test'],
            },
        ]);
    });

    it('кроме владельца никого — пусто', () => {
        expect(transferOptions([member()])).toEqual([]);
    });
});
