import { CABINET_ROLES } from '@/modules/entities/portal/cabinet/consts/cabinet-roles.const';
import {
    isKnownRole,
    roleTitle,
} from '@/modules/entities/portal/cabinet/lib/view/cabinet-role';
import { PERSON_CONFIRM_TEXT } from '../../consts/person-actions.const';
import type {
    AssignableRole,
    ConfirmAction,
    PeopleList,
    Person,
    PersonAction,
} from '../../model';
import { listTitles } from './people-lists.view';
import { personName } from './person.view';

/** Роль назначается прямо из списка; владелец — передачей прав. */
export const isAssignableRole = (role: string): role is AssignableRole =>
    isKnownRole(role) && role !== 'owner' && role !== 'pending';

/** Роли, которые можно дать, по старшинству. */
export const ASSIGNABLE_ROLES: readonly AssignableRole[] =
    CABINET_ROLES.filter(isAssignableRole);

export interface RoleOption<T extends string = string> {
    value: T;
    label: string;
}

/** Варианты роли при заведении. */
export const enrollRoleOptions = (): RoleOption<AssignableRole>[] =>
    ASSIGNABLE_ROLES.map(role => ({ value: role, label: roleTitle(role) }));

/** Варианты роли в строке: незнакомая текущая роль остаётся первой. */
export const roleOptions = (current: string): RoleOption[] => {
    const roles: string[] = ['owner', ...ASSIGNABLE_ROLES];
    return (roles.includes(current) ? roles : [current, ...roles]).map(
        role => ({ value: role, label: roleTitle(role) }),
    );
};

/** Завести можно того, кто есть в Битрикс24 и ещё без учётки. */
export const canEnroll = (person: Person): boolean =>
    person.status === 'none' && person.employee !== null;

export interface PersonActions {
    /** Кнопки на виду: то, чего строка ждёт. */
    buttons: PersonAction[];
    /** Остальное — в меню. */
    menu: PersonAction[];
}

/** Что можно сделать с человеком сейчас. */
export const personActions = (person: Person): PersonActions => {
    const { member, bitrixUserId } = person;
    // Человека, которого в Битрикс24 больше нет, из списков убирают целиком.
    const cleanup: PersonAction[] =
        bitrixUserId !== null && person.lists.length > 0 ? ['clearLists'] : [];

    if (canEnroll(person)) return { buttons: ['enroll'], menu: [] };
    if (!member) return { buttons: [], menu: cleanup };

    switch (person.status) {
        case 'request':
            return { buttons: ['approve', 'reject'], menu: [] };
        case 'revoked':
            return { buttons: ['restore'], menu: cleanup };
        case 'active':
            return {
                buttons: bitrixUserId === null ? ['link'] : [],
                menu: [
                    ...(bitrixUserId === null ? [] : ['relink' as const]),
                    'telegram',
                    ...(member.email && !member.emailVerified
                        ? ['confirmLetter' as const]
                        : []),
                    ...(member.email ? ['passwordLetter' as const] : []),
                    'revoke',
                ],
            };
        default:
            return { buttons: [], menu: [] };
    }
};

const DANGER_ACTIONS: ReadonlyArray<PersonAction | ConfirmAction> = [
    'reject',
    'revoke',
    'clearLists',
    'clearAfterRevoke',
];

/** Действие что-то забирает у человека — в меню и в окне красным. */
export const isDangerAction = (
    action: PersonAction | ConfirmAction,
): boolean => DANGER_ACTIONS.includes(action);

export interface ConfirmView {
    title: string;
    description: string;
    confirmLabel: string;
    cancelLabel: string;
    isDanger: boolean;
}

/** Что спросить перед действием: имя человека и списки — в самом вопросе. */
export const confirmView = (
    action: ConfirmAction,
    person: Person,
    lists: readonly PeopleList[],
): ConfirmView => {
    const text = PERSON_CONFIRM_TEXT[action];
    return {
        title: text.title,
        description: text.description(
            personName(person),
            listTitles(person.lists, lists).join(', '),
        ),
        confirmLabel: text.confirm,
        cancelLabel: text.cancel,
        isDanger: isDangerAction(action),
    };
};
