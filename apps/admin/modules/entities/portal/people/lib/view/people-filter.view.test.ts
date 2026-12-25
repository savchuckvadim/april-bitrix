import { describe, expect, it } from 'vitest';
import {
    enrolled,
    newcomer,
    personEmployee,
    personMember,
} from './person.fixture';
import {
    filterPeople,
    matchesQuery,
    statusCounts,
    statusFilterOf,
} from './people-filter.view';

const formerMember = enrolled({
    key: 'member:4',
    bitrixUserId: null,
    employee: null,
    member: personMember({
        firstName: 'Анна',
        lastName: 'Белова',
        email: 'belova@client.test',
        revoked: true,
    }),
    status: 'revoked',
});

const PEOPLE = [
    enrolled({ key: 'bx:1' }),
    newcomer({
        key: 'bx:2',
        employee: personEmployee({
            name: 'Семёнова Алёна',
            email: 'alena@client.test',
        }),
    }),
    enrolled({
        key: 'bx:3',
        status: 'request',
        employee: personEmployee({ name: 'Орлов Пётр', email: null }),
        member: personMember({ email: 'orlov@home.test', role: 'pending' }),
    }),
    formerMember,
];

const keys = (query: string, status: Parameters<typeof statusFilterOf>[1]) =>
    filterPeople(PEOPLE, { query, status }).map(person => person.key);

describe('поиск', () => {
    it('пустой запрос — все', () => {
        expect(keys('', 'all')).toEqual(['bx:1', 'bx:2', 'bx:3', 'member:4']);
        expect(keys('   ', 'all')).toHaveLength(4);
    });

    it('слова в любом порядке, регистр и «ё» не важны', () => {
        expect(keys('алена семенова', 'all')).toEqual(['bx:2']);
        expect(keys('СЕМЁН', 'all')).toEqual(['bx:2']);
    });

    it('по почте Битрикс24 и по почте учётки', () => {
        expect(keys('alena@', 'all')).toEqual(['bx:2']);
        expect(keys('orlov@home', 'all')).toEqual(['bx:3']);
    });

    it('учётку без сотрудника находит по её имени', () => {
        expect(matchesQuery(formerMember, 'белова')).toBe(true);
        expect(matchesQuery(formerMember, 'петров')).toBe(false);
    });
});

describe('отбор по статусу', () => {
    it.each([
        ['active', ['bx:1']],
        ['none', ['bx:2']],
        ['request', ['bx:3']],
        ['revoked', ['member:4']],
    ] as const)('%s', (status, expected) => {
        expect(keys('', status)).toEqual(expected);
    });

    it('отбор и поиск вместе', () => {
        expect(keys('client.test', 'none')).toEqual(['bx:2']);
        expect(keys('белова', 'active')).toEqual([]);
    });

    it('числа на чипах учитывают запрос', () => {
        expect(Object.fromEntries(statusCounts(PEOPLE, ''))).toEqual({
            all: 4,
            active: 1,
            none: 1,
            request: 1,
            revoked: 1,
        });
        expect(statusCounts(PEOPLE, 'белова').get('all')).toBe(1);
    });

    it('незнакомый чип отбор не меняет', () => {
        expect(statusFilterOf('request', 'all')).toBe('request');
        expect(statusFilterOf('что-то', 'active')).toBe('active');
    });
});
