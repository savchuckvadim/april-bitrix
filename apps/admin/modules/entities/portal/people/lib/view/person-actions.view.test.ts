import { describe, expect, it } from 'vitest';
import {
    enrolled,
    newcomer,
    PEOPLE_LISTS,
    personMember,
} from './person.fixture';
import {
    ASSIGNABLE_ROLES,
    canEnroll,
    confirmView,
    enrollRoleOptions,
    isAssignableRole,
    personActions,
    roleOptions,
} from './person-actions.view';

describe('роли', () => {
    it('назначить можно всё, кроме владельца и заявки, по старшинству', () => {
        expect(ASSIGNABLE_ROLES).toEqual([
            'director',
            'dept_head',
            'group_head',
            'member',
        ]);
        expect(isAssignableRole('owner')).toBe(false);
        expect(isAssignableRole('pending')).toBe(false);
        expect(isAssignableRole('auditor')).toBe(false);
    });

    it('в строке к ним добавлен владелец', () => {
        expect(roleOptions('member').map(option => option.label)).toEqual([
            'владелец',
            'директор',
            'руководитель отдела',
            'руководитель группы',
            'сотрудник',
        ]);
        expect(enrollRoleOptions()).toHaveLength(4);
    });

    it('незнакомая роль остаётся в списке как есть', () => {
        expect(roleOptions('auditor')[0]).toEqual({
            value: 'auditor',
            label: 'auditor',
        });
    });
});

describe('canEnroll', () => {
    it('только сотрудник Битрикс24 без учётки', () => {
        expect(canEnroll(newcomer())).toBe(true);
        expect(canEnroll(newcomer({ employee: null }))).toBe(false);
        expect(canEnroll(enrolled())).toBe(false);
    });
});

describe('personActions', () => {
    it('не заведён — «Завести»', () => {
        expect(personActions(newcomer())).toEqual({
            buttons: ['enroll'],
            menu: [],
        });
    });

    it('номер из рассылок, которого в Битрикс24 нет, — убрать из списков', () => {
        expect(
            personActions(
                newcomer({ employee: null, lists: ['owner_report'] }),
            ),
        ).toEqual({ buttons: [], menu: ['clearLists'] });
    });

    it('заявка — принять или отклонить', () => {
        expect(personActions(enrolled({ status: 'request' }))).toEqual({
            buttons: ['approve', 'reject'],
            menu: [],
        });
    });

    it('заведён — связь, ссылки, письма, снятие доступа', () => {
        expect(
            personActions(
                enrolled({ member: personMember({ emailVerified: false }) }),
            ),
        ).toEqual({
            buttons: [],
            menu: [
                'relink',
                'telegram',
                'confirmLetter',
                'passwordLetter',
                'revoke',
            ],
        });
    });

    it('почта подтверждена — письмо для подтверждения не предлагаем', () => {
        expect(personActions(enrolled()).menu).not.toContain('confirmLetter');
    });

    it('учётка без почты — писем нет', () => {
        expect(
            personActions(
                enrolled({
                    member: personMember({ email: null, emailVerified: false }),
                }),
            ).menu,
        ).toEqual(['relink', 'telegram', 'revoke']);
    });

    it('учётка без связи — «Связать» на виду', () => {
        const actions = personActions(
            enrolled({ bitrixUserId: null, employee: null }),
        );
        expect(actions.buttons).toEqual(['link']);
        expect(actions.menu).not.toContain('relink');
    });

    it('доступ снят — вернуть, а из списков убрать, если он в них есть', () => {
        const revoked = enrolled({
            status: 'revoked',
            member: personMember({ revoked: true }),
        });
        expect(personActions(revoked)).toEqual({
            buttons: ['restore'],
            menu: [],
        });
        expect(
            personActions({ ...revoked, lists: ['deal_audit'] }).menu,
        ).toEqual(['clearLists']);
    });
});

describe('confirmView', () => {
    it('передача прав называет нового владельца', () => {
        const view = confirmView('makeOwner', enrolled(), PEOPLE_LISTS);
        expect(view.description).toBe(
            'Права владельца перейдут к «Петров Иван», прежний владелец станет сотрудником.',
        );
        expect(view.isDanger).toBe(false);
    });

    it('вопрос о рассылках называет списки по-русски', () => {
        const view = confirmView(
            'clearAfterRevoke',
            enrolled({ lists: ['part_op', 'owner_report'] }),
            PEOPLE_LISTS,
        );
        expect(view.title).toBe('Убрать и из рассылок?');
        expect(view.description).toContain('ОП, Отчёт владельцу');
        expect(view.isDanger).toBe(true);
    });
});
