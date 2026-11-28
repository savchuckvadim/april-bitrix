/**
 * Раскладка полей сделки строками: каждая строка — коды полей в порядке слева
 * направо. Пара «с / по» стоит в одной строке и не разъезжается, как бы ни
 * текли поля в сетке.
 */
export type DealFieldRowLayout = readonly (readonly string[])[];

/**
 * Строки полей по раскладке из доступных полей. Нет поля в сделке (скрыто,
 * не заведено на портале) — строка сжимается: оставшееся поле остаётся в
 * своей строке и не переходит в чужую пару; строка без полей пропадает.
 * Поле, которого раскладка не знает, не теряется: оно идёт в конце своей
 * строкой. Код в нескольких строках раскладки берётся один раз, по первой.
 */
export const buildDealFieldRows = <T extends { code: string }>(
    layout: DealFieldRowLayout,
    fields: readonly T[],
): T[][] => {
    const byCode = new Map(fields.map(field => [field.code, field]));
    const placed = new Set<string>();
    const rows: T[][] = [];

    for (const codes of layout) {
        const row: T[] = [];
        for (const code of codes) {
            const field = byCode.get(code);
            if (!field || placed.has(code)) continue;
            placed.add(code);
            row.push(field);
        }
        if (row.length) rows.push(row);
    }

    for (const field of fields) {
        if (!placed.has(field.code)) rows.push([field]);
    }

    return rows;
};
