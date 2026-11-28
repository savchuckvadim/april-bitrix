/**
 * Выборка контактов по списку id.
 *
 * `crm.contact.list` отдаёт за вызов не больше одной страницы (50 строк), а
 * фильтр по `ID` с массивом работает как IN. Поэтому список id режется на
 * чанки по 50: каждый чанк целиком помещается в одну страницу ответа, и
 * постраничный обход не нужен.
 */

/** Размер страницы `crm.contact.list`. */
export const CONTACT_LIST_PAGE_SIZE = 50;

/** Команд в одном `callBatch` не больше 50. */
export const CONTACT_BATCH_CMD_LIMIT = 50;

/** Префикс команд батча выборки: `contact_list_0`, `contact_list_1`… */
export const CONTACT_LIST_CMD = 'contact_list_';

/** Положительные уникальные целые id в порядке появления. */
export const normalizeContactIds = (
    ids: ReadonlyArray<number | string | null | undefined>,
): number[] => {
    const seen = new Set<number>();
    for (const raw of ids) {
        const id = Number(raw);
        if (Number.isInteger(id) && id > 0) seen.add(id);
    }
    return [...seen];
};

/** Список → куски не длиннее `size`. */
export const chunkList = <T>(list: readonly T[], size: number): T[][] => {
    const chunks: T[][] = [];
    for (let index = 0; index < list.length; index += size) {
        chunks.push(list.slice(index, index + size));
    }
    return chunks;
};

/**
 * Строки в порядке запрошенных id. Контакт без прав или удалённый в ответе
 * отсутствует — он просто выпадает из результата.
 */
export const orderRowsByIds = <T extends { ID?: number | string }>(
    rows: readonly T[],
    ids: readonly number[],
): T[] => {
    const byId = new Map(rows.map(row => [Number(row.ID), row]));
    return ids.flatMap(id => {
        const row = byId.get(id);
        return row ? [row] : [];
    });
};
