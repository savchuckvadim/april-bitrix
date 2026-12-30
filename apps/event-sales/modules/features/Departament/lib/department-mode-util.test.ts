import type { BXUser } from '@workspace/bx';
import { describe, expect, it } from 'vitest';
import { canSwitchDepartmentMode } from './department-mode-util';

const user = (WORK_POSITION: string) =>
    ({ ID: 611, WORK_POSITION }) as unknown as BXUser;

describe('canSwitchDepartmentMode', () => {
    const manager = {
        user: user('Менеджер по продажам'),
        isTmc: false,
        isHead: false,
        isSuperUser: false,
    };

    it('менеджеру ОП переключатель не показываем', () => {
        expect(canSwitchDepartmentMode(manager)).toBe(false);
        expect(canSwitchDepartmentMode({ ...manager, user: null })).toBe(false);
    });

    it.each([
        ['сотрудник ТМЦ', { user: user('Менеджер ТМЦ') }],
        ['руководитель', { isHead: true }],
        ['суперпользователь', { isSuperUser: true }],
        ['режим ТМЦ уже включён — его надо чем-то выключить', { isTmc: true }],
    ])('%s — показываем', (_name, over) => {
        expect(canSwitchDepartmentMode({ ...manager, ...over })).toBe(true);
    });
});
