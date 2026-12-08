import type { KRow } from '../../model/types';

/**
 * Имя строки в документах: своё (переименовал менеджер на «Цены»), без него —
 * исходное. Легаси при переименовании писал своё имя прямо в `name`, бэк
 * печатает `name`, поэтому своё имя уходит туда же.
 */
export const rowDocName = (row: Pick<KRow, 'names'>): string =>
    row.names.alternativeName?.trim() || row.names.name;
