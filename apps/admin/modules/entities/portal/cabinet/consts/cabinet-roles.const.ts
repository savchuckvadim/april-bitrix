import type { CabinetRole } from '../model';

/** Роли кабинета портала по старшинству — в этом порядке их и показываем. */
export const CABINET_ROLES = [
    'owner',
    'director',
    'dept_head',
    'group_head',
    'member',
    'pending',
] as const;

export const CABINET_ROLE_TITLE: Record<CabinetRole, string> = {
    owner: 'владелец',
    director: 'директор',
    dept_head: 'руководитель отдела',
    group_head: 'руководитель группы',
    member: 'сотрудник',
    pending: 'заявка',
};

export const CABINET_ROLE_COLOR = {
    owner: 'april',
    director: 'grey',
    dept_head: 'grey',
    group_head: 'grey',
    member: 'grey',
    pending: 'warning',
} as const satisfies Record<CabinetRole, string>;
