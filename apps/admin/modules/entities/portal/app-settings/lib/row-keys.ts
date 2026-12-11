/**
 * Стабильные ключи строк формы, которая выводит строки из значения (JSON):
 * у самих строк id нет, а ключ по позиции при удалении и перестановке
 * оставлял бы набранный текст (и черновик полей) на чужой строке.
 *
 * Ключи двигаются вместе со строками; если число строк поменялось снаружи
 * (правка во вкладке «JSON»), ключи выдаются заново.
 */

let sequence = 0;
const nextKey = (): string => `row-${(sequence += 1)}`;

/** Ключи под нужное число строк: совпадает — те же, иначе новые. */
export const syncRowKeys = (keys: readonly string[], count: number): string[] =>
    keys.length === count ? [...keys] : Array.from({ length: count }, nextKey);

export const appendRowKey = (keys: readonly string[]): string[] => [...keys, nextKey()];

export const removeRowKey = (keys: readonly string[], index: number): string[] =>
    keys.filter((_, at) => at !== index);
