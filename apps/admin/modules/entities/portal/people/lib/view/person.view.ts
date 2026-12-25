import type { Tone } from '@workspace/april-ui/tones';
import { PERSON_STATUS_VIEW, PERSON_TEXT } from '../../consts/people.const';
import type { Person, PersonMember, PersonTelegram } from '../../model';

/** Подпись с цветом: заметка об учётке, статус. */
export interface PersonNote {
    label: string;
    tone: Tone;
}

/** ФИО учётки; не заполнено — пусто. */
export const memberName = (member: PersonMember): string =>
    `${member.lastName} ${member.firstName}`.trim();

/** Как назвать человека: имя из Битрикс24, из учётки, почта или номер. */
export const personName = (person: Person): string => {
    const { employee, member, bitrixUserId } = person;
    return (
        employee?.name.trim() ||
        (member && (memberName(member) || member.email)) ||
        (bitrixUserId && PERSON_TEXT.unknownEmployee(bitrixUserId)) ||
        PERSON_TEXT.noName
    );
};

/** Должность и отделы одной строкой; нечего показать — null. */
export const employeeDetails = (person: Person): string | null => {
    if (!person.employee) return null;
    const { position, departments } = person.employee;
    return (
        [position, departments.join(', ')].filter(Boolean).join(' · ') || null
    );
};

/**
 * Что не так со связью человека и Битрикс24. Битрикс24 не ответил — «уволен»
 * не говорим: мы этого не знаем.
 */
export const employeeWarning = (
    person: Person,
    employeesLoaded: boolean,
): string | null => {
    if (person.employee) return null;
    if (person.bitrixUserId === null) return PERSON_TEXT.notLinked;
    return employeesLoaded ? PERSON_TEXT.employeeMissing : null;
};

/** Что с почтой и паролем учётки. */
export const accountNotes = (member: PersonMember): PersonNote[] => {
    const notes: PersonNote[] = [];
    if (member.email) {
        notes.push(
            member.emailVerified
                ? { label: PERSON_TEXT.emailVerified, tone: 'success' }
                : { label: PERSON_TEXT.emailNotVerified, tone: 'warning' },
        );
    }
    if (!member.hasPassword) {
        notes.push({ label: PERSON_TEXT.noPassword, tone: 'warning' });
    }
    return notes;
};

const isKnownStatus = (
    status: string,
): status is keyof typeof PERSON_STATUS_VIEW =>
    Object.keys(PERSON_STATUS_VIEW).includes(status);

/** Статус строки; незнакомый — как пришёл. */
export const personStatus = (person: Person): PersonNote => {
    const status: string = person.status;
    return isKnownStatus(status)
        ? PERSON_STATUS_VIEW[status]
        : { label: status, tone: 'muted' };
};

/** Как подписать привязанный Telegram: имя и @ник, что есть. */
export const telegramLabel = (telegram: PersonTelegram): string =>
    [telegram.displayName, telegram.username && `@${telegram.username}`]
        .filter(Boolean)
        .join(' · ') || PERSON_TEXT.telegramNoName;
