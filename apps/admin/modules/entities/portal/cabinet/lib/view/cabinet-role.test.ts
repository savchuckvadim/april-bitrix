import { describe, expect, it } from 'vitest';
import { CABINET_ROLES } from '../../consts/cabinet-roles.const';
import type { CabinetMember } from '../../model';
import {
    isKnownRole,
    membersSummary,
    roleColor,
    roleTitle,
} from './cabinet-role';

const member = (patch: Partial<CabinetMember> = {}): CabinetMember => ({
    id: 'm-1',
    userId: 1,
    email: 'ivan@client.test',
    firstName: 'Иван',
    lastName: 'Петров',
    role: 'member',
    bitrixUserId: '7',
    revoked: false,
    hasPassword: true,
    createdAt: null,
    ...patch,
});

describe('роли кабинета', () => {
    it('порядок и подписи', () => {
        expect(CABINET_ROLES.map(roleTitle)).toEqual([
            'владелец',
            'директор',
            'руководитель отдела',
            'руководитель группы',
            'сотрудник',
            'заявка',
        ]);
    });

    it('незнакомая роль — как пришла, серым', () => {
        expect(isKnownRole('auditor')).toBe(false);
        expect(roleTitle('auditor')).toBe('auditor');
        expect(roleColor('auditor')).toBe('grey');
        expect(roleTitle('toString')).toBe('toString');
    });

    it('владелец и заявка выделены цветом', () => {
        expect(roleColor('owner')).toBe('april');
        expect(roleColor('pending')).toBe('warning');
        expect(roleColor('director')).toBe('grey');
    });
});

describe('membersSummary', () => {
    it('считает действующих и заявки, снятый доступ не в счёт', () => {
        expect(
            membersSummary([
                member({ id: 'm-1', role: 'owner' }),
                member({ id: 'm-2', role: 'director' }),
                member({ id: 'm-3', role: 'pending' }),
                member({ id: 'm-4', revoked: true }),
            ]),
        ).toEqual({ active: 2, pending: 1, owner: 'Петров Иван' });
    });

    it('владельца нет или у него снят доступ', () => {
        expect(membersSummary([])).toEqual({
            active: 0,
            pending: 0,
            owner: null,
        });
        expect(
            membersSummary([member({ role: 'owner', revoked: true })]).owner,
        ).toBeNull();
    });

    it('владелец без имени — по почте', () => {
        expect(
            membersSummary([
                member({ role: 'owner', firstName: '', lastName: '' }),
            ]).owner,
        ).toBe('ivan@client.test');
    });
});
