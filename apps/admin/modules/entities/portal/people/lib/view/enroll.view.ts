import { ENROLL_TEXT } from '../../consts/enroll.const';
import type {
    AssignableRole,
    EnrollDraft,
    EnrollLetter,
    EnrollPayload,
    EnrollPerson,
    Person,
} from '../../model';
import { isAssignableRole } from './person-actions.view';
import { personName } from './person.view';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Так сервер называет сотрудника без ФИО в профиле. */
const NAMELESS = /^Сотрудник \d+$/;

export type FullName = Pick<EnrollDraft, 'lastName' | 'firstName'>;

/** «Фамилия Имя» из Битрикс24 — в два поля; одно слово считаем именем. */
export const splitName = (fullName: string): FullName => {
    const name = fullName.trim();
    if (NAMELESS.test(name)) return { lastName: '', firstName: '' };
    const [first = '', ...rest] = name.split(/\s+/);
    return rest.length > 0
        ? { lastName: first, firstName: rest.join(' ') }
        : { lastName: '', firstName: first };
};

/** Заполненная форма: из учётки, если она была, иначе — из Битрикс24. */
export const enrollDraft = (person: Person): EnrollDraft => {
    const { key, bitrixUserId, employee, member } = person;
    const { lastName, firstName } =
        member ?? splitName(employee?.name ?? '');
    return {
        key,
        name: personName(person),
        bitrixUserId,
        email: member?.email ?? employee?.email ?? '',
        lastName,
        firstName,
    };
};

/** Роль по умолчанию: прежняя, если её можно назначить, иначе «сотрудник». */
export const initialRole = (person: Person): AssignableRole =>
    person.member && isAssignableRole(person.member.role)
        ? person.member.role
        : 'member';

/** Письмо по умолчанию: пароль уже есть — беспокоить человека незачем. */
export const initialLetter = (person: Person): EnrollLetter =>
    person.member?.hasPassword ? 'none' : 'password';

/** Что не так с почтой; null — всё в порядке. */
export const emailProblem = (email: string): string | null => {
    if (!email.trim()) return ENROLL_TEXT.noEmail;
    return EMAIL.test(email.trim()) ? null : ENROLL_TEXT.badEmail;
};

export type DraftField = 'email' | 'lastName' | 'firstName';

/** Ошибки формы одного человека по полям. */
export const draftErrors = (
    draft: EnrollDraft,
): Record<DraftField, string | null> => ({
    email: emailProblem(draft.email),
    lastName: draft.lastName.trim() ? null : ENROLL_TEXT.noLastName,
    firstName: draft.firstName.trim() ? null : ENROLL_TEXT.noFirstName,
});

export const isDraftReady = (draft: EnrollDraft): boolean =>
    Object.values(draftErrors(draft)).every(error => error === null);

const sameEmail = (left: string, right: string): boolean =>
    left.trim().toLowerCase() === right.trim().toLowerCase();

/**
 * Почему человека нельзя завести в пачке; null — можно. Здесь правится
 * только почта, поэтому без имени или фамилии — заводить отдельно.
 */
export const batchProblem = (
    draft: EnrollDraft,
    drafts: readonly EnrollDraft[],
): string | null => {
    if (!draft.lastName.trim() || !draft.firstName.trim()) {
        return ENROLL_TEXT.noFullName;
    }
    const problem = emailProblem(draft.email);
    if (problem) return problem;
    return drafts.some(
        other =>
            other.key !== draft.key && sameEmail(other.email, draft.email),
    )
        ? ENROLL_TEXT.duplicateEmail
        : null;
};

export const isBatchReady = (drafts: readonly EnrollDraft[]): boolean =>
    drafts.length > 0 &&
    drafts.every(draft => batchProblem(draft, drafts) === null);

const enrollPerson = (
    draft: EnrollDraft,
    role: AssignableRole,
): EnrollPerson => ({
    ...(draft.bitrixUserId === null
        ? {}
        : { bitrixUserId: draft.bitrixUserId }),
    email: draft.email.trim(),
    firstName: draft.firstName.trim(),
    lastName: draft.lastName.trim(),
    role,
});

/** Тело запроса «Завести» — и для одного, и для пачки. */
export const enrollPayload = (
    drafts: readonly EnrollDraft[],
    role: AssignableRole,
    letter: EnrollLetter,
): EnrollPayload => ({
    people: drafts.map(draft => enrollPerson(draft, role)),
    letter,
});
