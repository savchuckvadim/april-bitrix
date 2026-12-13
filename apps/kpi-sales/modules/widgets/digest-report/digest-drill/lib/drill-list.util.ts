/**
 * Список «что за числом»: поиск по тексту, страницы по 50 строк, строка
 * с числом строк. Чистые функции, общие для записей KPI и задач.
 */

/** Строк на странице экрана. */
export const DRILL_PAGE_SIZE = 50;

/** Запрос поиска в сравнимом виде; пусто — без поиска. */
export const normalizeQuery = (text: string): string => text.trim().toLocaleLowerCase('ru');

/** Строки, в тексте которых есть запрос (запрос уже нормализован). */
export const filterByQuery = <T extends { searchText: string }>(
    items: readonly T[],
    query: string,
): T[] => (query ? items.filter(item => item.searchText.includes(query)) : [...items]);

/** Текст для поиска: части через пробел, в нижнем регистре. */
export const searchTextOf = (parts: readonly (string | number | null | undefined)[]): string =>
    parts
        .filter(part => part !== null && part !== undefined && part !== '')
        .join(' ')
        .toLocaleLowerCase('ru');

export const pageCountOf = (total: number): number =>
    Math.max(1, Math.ceil(total / DRILL_PAGE_SIZE));

/** Номер страницы в допустимых границах (список мог сократиться). */
export const clampPage = (page: number, total: number): number =>
    Math.min(Math.max(1, page), pageCountOf(total));

/** Строки страницы (страницы с 1). */
export const pageItems = <T>(items: readonly T[], page: number): T[] => {
    const current = clampPage(page, items.length);
    return items.slice((current - 1) * DRILL_PAGE_SIZE, current * DRILL_PAGE_SIZE);
};

export interface DrillCountInput {
    /** «Записей» / «Задач». */
    unit: string;
    /** Всего за числом. */
    total: number;
    /** Сколько строк уже есть на экране (задачи подгружаются страницами). */
    loaded: number;
    /** Сколько осталось после поиска. */
    found: number;
    query: string;
    loading: boolean;
}

/** «Задач: 127», «Загружено 100 из 127…», «Найдено: 3 из 127». */
export const drillCountText = ({
    unit,
    total,
    loaded,
    found,
    query,
    loading,
}: DrillCountInput): string => {
    const base = query ? `Найдено: ${found} из ${loaded}` : `${unit}: ${total}`;
    return loading && loaded < total ? `${base} · загружено ${loaded} из ${total}…` : base;
};
