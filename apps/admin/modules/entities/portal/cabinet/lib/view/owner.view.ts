import type { ComboboxOption } from '@workspace/april-ui/fields';
import type { StartedOwnerLink } from '@/modules/entities/connect/model';
import { PERSON_TEXT } from '@/modules/entities/portal/people/consts/people.const';
import type { CabinetMember } from '../../model';
import { memberTitle, roleTitle } from './cabinet-role';
import { emailMark, type EmailMark } from './email-mark';

/** Какую ссылку отправляют владельцу. */
export type OwnerLetterKind = StartedOwnerLink['kind'];

/**
 * Чего ждём от владельца: пароля нет — ссылка на пароль, она подтвердит и
 * почту; пароль есть, а почта не подтверждена — ссылка для почты. Всё
 * готово, нет почты или сервер о ней не сказал — отправлять нечего.
 */
export const ownerLetterKind = ({
    email,
    hasPassword,
    emailVerified,
}: Pick<
    CabinetMember,
    'email' | 'hasPassword' | 'emailVerified'
>): OwnerLetterKind | null => {
    if (!email) return null;
    if (!hasPassword) return 'password';
    return emailVerified === false ? 'confirm' : null;
};

/** Что с учёткой владельца: почта и, если его нет, пароль. */
export const accountMarks = (owner: CabinetMember): EmailMark[] => {
    const email = emailMark(owner);
    return [
        ...(email ? [email] : []),
        ...(owner.hasPassword
            ? []
            : [{ label: PERSON_TEXT.noPassword, tone: 'warning' as const }]),
    ];
};

/** Кому можно передать права: все с действующим доступом и заявки. */
export const transferOptions = (
    members: readonly CabinetMember[],
): ComboboxOption[] =>
    members
        .filter(member => !member.revoked && member.role !== 'owner')
        .map(member => ({
            value: member.id,
            label: memberTitle(member),
            hint: roleTitle(member.role),
            keywords: member.email ? [member.email] : [],
        }));
