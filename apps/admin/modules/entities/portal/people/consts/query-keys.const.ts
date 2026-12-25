/** Люди одного портала: `[...PEOPLE_KEY, portalId]`. */
export const PEOPLE_KEY = ['portal-people'] as const;

/**
 * Что ещё показывает участников портала и устаревает после действий с ними:
 * вкладка «Кабинет» и страница клиента. Сводку шагов подключения мастер
 * перечитывает сам.
 */
export const PEOPLE_RELATED_KEYS: ReadonlyArray<readonly string[]> = [
    ['portal-cabinet'],
    ['client-overview'],
];
