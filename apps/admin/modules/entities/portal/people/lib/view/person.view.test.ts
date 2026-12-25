import { describe, expect, it } from 'vitest';
import type { PersonStatus } from '../../model';
import {
    enrolled,
    newcomer,
    personEmployee,
    personMember,
} from './person.fixture';
import {
    accountNotes,
    employeeDetails,
    employeeWarning,
    personName,
    personStatus,
    telegramLabel,
} from './person.view';

describe('personName', () => {
    it('имя из Битрикс24 важнее имени учётки', () => {
        expect(
            personName(
                enrolled({ member: personMember({ lastName: 'Другой' }) }),
            ),
        ).toBe('Петров Иван');
    });

    it('без сотрудника — имя учётки, потом почта', () => {
        expect(personName(enrolled({ employee: null }))).toBe('Петров Иван');
        expect(
            personName(
                enrolled({
                    employee: null,
                    member: personMember({ firstName: '', lastName: '' }),
                }),
            ),
        ).toBe('ivan@client.test');
    });

    it('никого не нашли — номер, а без номера — «Без имени»', () => {
        expect(personName(newcomer({ employee: null }))).toBe(
            'Сотрудник Битрикс24 № 7',
        );
        expect(
            personName(newcomer({ employee: null, bitrixUserId: null })),
        ).toBe('Без имени');
    });
});

describe('employeeDetails', () => {
    it('должность и отделы', () => {
        expect(
            employeeDetails(
                newcomer({
                    employee: personEmployee({ departments: ['ОП', 'ТМЦ'] }),
                }),
            ),
        ).toBe('Менеджер · ОП, ТМЦ');
    });

    it('нечего показать — null', () => {
        expect(
            employeeDetails(
                newcomer({
                    employee: personEmployee({
                        position: null,
                        departments: [],
                    }),
                }),
            ),
        ).toBeNull();
        expect(employeeDetails(newcomer({ employee: null }))).toBeNull();
    });
});

describe('employeeWarning', () => {
    it('сотрудник найден — без замечаний', () => {
        expect(employeeWarning(enrolled(), true)).toBeNull();
    });

    it('учётка без связи и сотрудник, которого больше нет', () => {
        expect(
            employeeWarning(
                enrolled({ employee: null, bitrixUserId: null }),
                true,
            ),
        ).toBe('Не связан с сотрудником Битрикс24');
        expect(employeeWarning(newcomer({ employee: null }), true)).toBe(
            'В Битрикс24 не найден или уволен',
        );
    });

    it('Битрикс24 не ответил — «уволен» не пишем', () => {
        expect(employeeWarning(newcomer({ employee: null }), false)).toBeNull();
    });
});

describe('accountNotes', () => {
    const labels = (patch: Parameters<typeof personMember>[0]) =>
        accountNotes(personMember(patch)).map(note => note.label);

    it('почта подтверждена, пароль есть', () => {
        expect(labels({})).toEqual(['почта подтверждена']);
    });

    it('почта не подтверждена и пароля нет', () => {
        expect(labels({ emailVerified: false, hasPassword: false })).toEqual([
            'почта не подтверждена',
            'пароль не задан',
        ]);
    });

    it('почты нет — о подтверждении не пишем', () => {
        expect(labels({ email: null, emailVerified: false })).toEqual([]);
    });
});

describe('personStatus', () => {
    it.each([
        ['none', 'не заведён'],
        ['request', 'заявка'],
        ['active', 'заведён'],
        ['revoked', 'доступ снят'],
    ] as const)('%s — «%s»', (status, label) => {
        expect(personStatus(newcomer({ status })).label).toBe(label);
    });

    it('незнакомый статус — как пришёл', () => {
        expect(
            personStatus(newcomer({ status: 'paused' as PersonStatus })),
        ).toEqual({ label: 'paused', tone: 'muted' });
    });
});

describe('telegramLabel', () => {
    it('имя и ник, что есть', () => {
        const telegram = { bindingId: 't-1', username: 'ivan', displayName: 'Иван' };
        expect(telegramLabel(telegram)).toBe('Иван · @ivan');
        expect(telegramLabel({ ...telegram, displayName: null })).toBe('@ivan');
        expect(
            telegramLabel({ ...telegram, username: null, displayName: null }),
        ).toBe('привязан');
    });
});
