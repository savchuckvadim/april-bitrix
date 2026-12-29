import type { ComboboxOption } from '@workspace/april-ui/fields';
import type { BXUser } from '@workspace/bx';

const NAMELESS_TEXT = 'Сотрудник без имени';

/** «Фамилия Имя»: по одному имени тёзок не различить. */
export const getFullName = ({ LAST_NAME, NAME }: BXUser): string =>
    [LAST_NAME, NAME]
        .map(part => part?.trim())
        .filter(Boolean)
        .join(' ');

export const toParticipantOptions = (users: BXUser[]): ComboboxOption[] =>
    users.map(user => ({
        value: String(user.ID),
        label: getFullName(user) || user.EMAIL || NAMELESS_TEXT,
        hint: user.WORK_POSITION || undefined,
        // Без номера список принял бы полных тёзок за одну строку.
        keywords: [String(user.ID)],
    }));

export const isSamePerson = (person: BXUser | null, userId: string): boolean =>
    Number(person?.ID) === Number(userId);
