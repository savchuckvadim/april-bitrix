import type { BXUser } from '@workspace/bx';
import type { DataImportEmployee } from '@/modules/entities/data-import';

/** Сотрудники для раздела: имена по id и все активные сотрудники портала. */
export interface DataImportEmployees {
    names: ReadonlyMap<string, string>;
    /** Все активные сотрудники портала — выбор ответственных. */
    portal: readonly DataImportEmployee[];
    /** Список сотрудников портала ещё грузится. */
    loading: boolean;
    error: string | null;
}

const fullName = (user: Pick<BXUser, 'NAME' | 'LAST_NAME' | 'ID'>): string =>
    [user.LAST_NAME, user.NAME].map(part => (part ?? '').trim()).filter(Boolean).join(' ') ||
    String(user.ID);

/**
 * Имена по Bitrix-id: структура отделов продаж, реальный пользователь
 * фрейма (его может не быть в структуре) и все сотрудники портала — у
 * загрузок бывают авторы-руководители вне отделов продаж.
 */
export const dataImportEmployeeNames = (
    departments: ReadonlyArray<{ allUsers: readonly BXUser[] }>,
    realUser: BXUser | null,
    portal: readonly DataImportEmployee[],
): Map<string, string> => {
    const names = new Map<string, string>();
    for (const employee of portal) names.set(String(employee.id), employee.name);
    for (const dep of departments) {
        for (const user of dep.allUsers) {
            if (user?.ID && !names.has(String(user.ID))) names.set(String(user.ID), fullName(user));
        }
    }
    if (realUser?.ID && !names.has(String(realUser.ID))) {
        names.set(String(realUser.ID), fullName(realUser));
    }
    return names;
};
