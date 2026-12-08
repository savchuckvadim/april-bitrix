import { describe, expect, it } from 'vitest';
import { documentSignerOf } from '../../../offer-document/lib/manager.util';
import { resolveAssigneeId } from '../utils/assignee-id.util';
import type { IBXUser } from '@bitrix/domain/interfaces/bitrix.interface';

describe('resolveAssigneeId', () => {
    it('ответственный сделки, без сделки — компании', () => {
        expect(resolveAssigneeId({ ASSIGNED_BY_ID: '12' }, { ASSIGNED_BY_ID: '7' })).toBe(12);
        expect(resolveAssigneeId(null, { ASSIGNED_BY_ID: '7' })).toBe(7);
        expect(resolveAssigneeId(null, null)).toBe(0);
    });
});

describe('documentSignerOf', () => {
    const user = { ID: '5', NAME: 'Текущий' } as unknown as IBXUser;
    const assignee = { ID: '12', NAME: 'Ответственный' } as unknown as IBXUser;

    it('документ подписывает ответственный, пока не прочитан — текущий', () => {
        expect(documentSignerOf({ user, assignedUser: assignee })).toBe(assignee);
        expect(documentSignerOf({ user, assignedUser: null })).toBe(user);
    });
});
