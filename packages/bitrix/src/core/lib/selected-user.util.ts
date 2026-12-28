import type { BxSelectedUser } from '../dto/bx-selected-user';

const textOf = (value: unknown): string =>
    typeof value === 'string' ? value.trim() : '';

/**
 * Ответ штатного окна выбора сотрудника → сотрудник. Окно с одним выбором
 * отвечает объектом; список из одного разбирается так же. Без id выбирать
 * некого: null.
 */
export const toBxSelectedUser = (raw: unknown): BxSelectedUser | null => {
    const user: unknown = Array.isArray(raw) ? raw[0] : raw;
    if (typeof user !== 'object' || user === null) return null;
    const { id, name, position } = user as Record<string, unknown>;
    const userId = Number(id);
    if (!Number.isInteger(userId) || userId <= 0) return null;
    return {
        id: userId,
        name: textOf(name) || `Сотрудник № ${userId}`,
        position: textOf(position),
    };
};
