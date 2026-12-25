import {
    CABINET_ROLE_COLOR,
    CABINET_ROLE_TITLE,
    CABINET_ROLES,
} from '../../consts/cabinet-roles.const';
import type { CabinetMember, CabinetRole } from '../../model';

/** Роль, о которой админка знает: бэк может выйти с новой раньше фронта. */
export const isKnownRole = (role: string): role is CabinetRole =>
    CABINET_ROLES.some(known => known === role);

/** Подпись роли; незнакомая роль — как пришла. */
export const roleTitle = (role: string): string =>
    isKnownRole(role) ? CABINET_ROLE_TITLE[role] : role;

/** Цвет значка роли; у незнакомой — спокойный серый. */
export const roleColor = (
    role: string,
): (typeof CABINET_ROLE_COLOR)[CabinetRole] =>
    isKnownRole(role) ? CABINET_ROLE_COLOR[role] : 'grey';

export interface MembersSummary {
    /** У кого доступ действует, кроме заявок. */
    active: number;
    pending: number;
    /** Имя владельца; null — владельца нет. */
    owner: string | null;
}

/** Коротко об участниках: сколько с доступом, сколько заявок, кто владелец. */
export const membersSummary = (
    members: readonly CabinetMember[],
): MembersSummary => {
    const current = members.filter(member => !member.revoked);
    const owner = current.find(member => member.role === 'owner');
    return {
        active: current.filter(member => member.role !== 'pending').length,
        pending: current.filter(member => member.role === 'pending').length,
        owner: owner
            ? `${owner.lastName} ${owner.firstName}`.trim() ||
              owner.email ||
              roleTitle(owner.role)
            : null,
    };
};
