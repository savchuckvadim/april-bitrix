/**
 * Строки значения «Итогов разговора» со своим тоном (пункты чек-листов
 * «Хвост» и «5К»). Тип строки берётся из `CallPageFactDto['lines']`, поэтому
 * после перегенерации клиента API файл менять не нужно.
 */
import type { CallPageFactDto } from '../model/types';

/** Строка значения со своим тоном. */
export type CallPageFactLine = NonNullable<CallPageFactDto['lines']>[number];

/**
 * Строки значения, которые рисуются по отдельности. Пустой список — рисовать
 * `value` целиком: у других показателей, у старого сервера и при
 * нераспознанном тексте поля нет или оно пустое.
 */
export const factLinesOf = (fact: Pick<CallPageFactDto, 'lines'>): CallPageFactLine[] =>
    fact.lines ?? [];
