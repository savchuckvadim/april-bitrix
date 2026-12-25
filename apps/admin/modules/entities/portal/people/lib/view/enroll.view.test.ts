import { describe, expect, it } from 'vitest';
import type { EnrollDraft } from '../../model';
import {
    enrolled,
    newcomer,
    personEmployee,
    personMember,
} from './person.fixture';
import {
    batchProblem,
    draftErrors,
    emailProblem,
    enrollDraft,
    enrollPayload,
    initialLetter,
    initialRole,
    isBatchReady,
    isDraftReady,
    splitName,
} from './enroll.view';

const draft = (patch: Partial<EnrollDraft> = {}): EnrollDraft => ({
    ...enrollDraft(newcomer()),
    ...patch,
});

describe('splitName', () => {
    it('первое слово — фамилия, остальное — имя', () => {
        expect(splitName(' Петров  Иван ')).toEqual({
            lastName: 'Петров',
            firstName: 'Иван',
        });
        expect(splitName('Петров Иван Сергеевич').firstName).toBe(
            'Иван Сергеевич',
        );
    });

    it('одно слово — имя, фамилию впишет человек', () => {
        expect(splitName('Анна')).toEqual({ lastName: '', firstName: 'Анна' });
    });

    it('без ФИО в профиле — оба поля пустые', () => {
        const empty = { lastName: '', firstName: '' };
        expect(splitName('Сотрудник 15')).toEqual(empty);
        expect(splitName('')).toEqual(empty);
    });
});

describe('форма заполнена заранее', () => {
    it('не заведён — из Битрикс24', () => {
        expect(enrollDraft(newcomer())).toEqual({
            key: 'bx:7',
            name: 'Петров Иван',
            bitrixUserId: '7',
            email: 'ivan@client.test',
            lastName: 'Петров',
            firstName: 'Иван',
        });
        expect(initialRole(newcomer())).toBe('member');
        expect(initialLetter(newcomer())).toBe('password');
    });

    it('доступ снят — из прежней учётки, с прежней ролью', () => {
        const revoked = enrolled({
            status: 'revoked',
            member: personMember({
                email: 'old@home.test',
                role: 'director',
                revoked: true,
            }),
        });
        expect(enrollDraft(revoked).email).toBe('old@home.test');
        expect(initialRole(revoked)).toBe('director');
        expect(initialLetter(revoked)).toBe('none');
    });

    it('бывший владелец возвращается сотрудником', () => {
        expect(
            initialRole(enrolled({ member: personMember({ role: 'owner' }) })),
        ).toBe('member');
    });
});

describe('проверка формы', () => {
    it('почта', () => {
        expect(emailProblem('ivan@client.test')).toBeNull();
        expect(emailProblem('  ')).toBe('Впишите почту');
        expect(emailProblem('ivan@client')).toBe(
            'Проверьте почту: адрес с ошибкой',
        );
    });

    it('без фамилии форма не готова', () => {
        expect(isDraftReady(draft())).toBe(true);
        expect(isDraftReady(draft({ lastName: ' ' }))).toBe(false);
        expect(draftErrors(draft({ lastName: '' })).lastName).toBe(
            'Впишите фамилию',
        );
    });
});

describe('пачка', () => {
    const ivan = draft();
    const anna = draft({
        key: 'bx:8',
        name: 'Белова Анна',
        bitrixUserId: '8',
        email: 'anna@client.test',
        lastName: 'Белова',
        firstName: 'Анна',
    });

    it('готова, когда готовы все', () => {
        expect(isBatchReady([ivan, anna])).toBe(true);
        expect(isBatchReady([ivan, { ...anna, email: '' }])).toBe(false);
        expect(isBatchReady([])).toBe(false);
    });

    it('без имени — завести отдельно', () => {
        const nameless = enrollDraft(
            newcomer({ employee: personEmployee({ name: 'Анна' }) }),
        );
        expect(batchProblem(nameless, [nameless])).toBe(
            'Нет имени или фамилии — уберите и заведите отдельно',
        );
    });

    it('одна почта на двоих не проходит', () => {
        const twin = { ...anna, email: 'IVAN@client.test' };
        expect(batchProblem(twin, [ivan, twin])).toBe(
            'Такая почта уже есть у другого в этом списке',
        );
    });
});

describe('enrollPayload', () => {
    it('один человек: лишние пробелы убраны', () => {
        expect(
            enrollPayload(
                [draft({ email: ' ivan@client.test ', lastName: ' Петров ' })],
                'director',
                'password',
            ),
        ).toEqual({
            people: [
                {
                    bitrixUserId: '7',
                    email: 'ivan@client.test',
                    firstName: 'Иван',
                    lastName: 'Петров',
                    role: 'director',
                },
            ],
            letter: 'password',
        });
    });

    it('пачка: роль и письмо — общие', () => {
        const body = enrollPayload(
            [draft(), draft({ key: 'bx:8', bitrixUserId: '8' })],
            'member',
            'none',
        );
        expect(body.letter).toBe('none');
        expect(body.people.map(person => person.bitrixUserId)).toEqual([
            '7',
            '8',
        ]);
        expect(body.people.every(person => person.role === 'member')).toBe(
            true,
        );
    });

    it('учётка без сотрудника уходит без номера Битрикс24', () => {
        const { people } = enrollPayload(
            [draft({ bitrixUserId: null })],
            'member',
            'none',
        );
        expect(people[0]).not.toHaveProperty('bitrixUserId');
    });
});
