import { describe, expect, it } from 'vitest';
import {
    CABINET_ROLE_TITLE,
    cabinetRoleTitle,
    isCabinetMember,
} from '@workspace/bitrix/src/cabinet/cabinet.types';

/**
 * Помощник и подписи живут в `packages/bitrix`, а проверяются здесь: экраны
 * кабинета — единственные, кто ими пользуется.
 */
describe('подписи ролей кабинета', () => {
    it('по старшинству, по-русски', () => {
        expect(Object.values(CABINET_ROLE_TITLE)).toEqual([
            'владелец',
            'директор',
            'руководитель отдела',
            'руководитель группы',
            'сотрудник',
            'заявка',
        ]);
    });

    it('незнакомая роль — «сотрудник», без кода на экране', () => {
        expect(cabinetRoleTitle('director')).toBe('директор');
        expect(cabinetRoleTitle('auditor')).toBe('сотрудник');
        expect(cabinetRoleTitle('toString')).toBe('сотрудник');
    });
});

describe('isCabinetMember', () => {
    it.each(['director', 'dept_head', 'group_head', 'member', 'auditor'])(
        '%s — участник',
        role => {
            expect(isCabinetMember(role)).toBe(true);
        },
    );

    it('владелец, заявка и «роли нет» — не участник', () => {
        expect(isCabinetMember('owner')).toBe(false);
        expect(isCabinetMember('pending')).toBe(false);
        expect(isCabinetMember(null)).toBe(false);
    });
});
