import type { MultiComboboxOption } from '@workspace/april-ui';
import type { BXUser } from '@workspace/bx';

/** Сотрудники структуры: имена по id и варианты выбора ответственных. */
export interface DataImportEmployees {
    names: ReadonlyMap<string, string>;
    options: MultiComboboxOption[];
}

const fullName = (user: Pick<BXUser, 'NAME' | 'LAST_NAME' | 'ID'>): string =>
    [user.LAST_NAME, user.NAME].map(part => (part ?? '').trim()).filter(Boolean).join(' ') ||
    String(user.ID);

/**
 * Все сотрудники отделов продаж без повторов (один человек бывает в
 * нескольких отделах), по алфавиту фамилий. Реальный пользователь фрейма
 * добавляется, даже если его нет в структуре: его имя нужно в списке загрузок.
 */
export const dataImportEmployees = (
    departments: ReadonlyArray<{ allUsers: readonly BXUser[] }>,
    realUser: BXUser | null,
): DataImportEmployees => {
    const byId = new Map<string, BXUser>();
    for (const dep of departments) {
        for (const user of dep.allUsers) {
            if (user?.ID) byId.set(String(user.ID), user);
        }
    }
    const inStructure = [...byId.values()].sort((a, b) =>
        fullName(a).localeCompare(fullName(b), 'ru'),
    );
    const names = new Map(inStructure.map(user => [String(user.ID), fullName(user)]));
    if (realUser?.ID && !names.has(String(realUser.ID))) {
        names.set(String(realUser.ID), fullName(realUser));
    }
    return {
        names,
        options: inStructure.map(user => ({ value: String(user.ID), label: fullName(user) })),
    };
};
