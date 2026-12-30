import type { Catalog } from '../../catalog';
import type { Composition } from '../../composition';

/** Энциклопедии пакета по каталогу; состав пакета каталогу неизвестен — пусто */
const packetErs = (catalog: Catalog, packet: string): string[] => catalog.infoblocks[packet]?.children ?? [];

/**
 * Наполнения двух сторон таблицы сравнения. Пакет энциклопедий, который есть у
 * обеих, остаётся пакетом, остальные раскрыты по энциклопедиям. Иначе пакет
 * одной стороны и отдельная энциклопедия другой встали бы в разные строки, и
 * таблица показала бы серую ячейку там, где энциклопедия есть, только в пакете.
 *
 * Энциклопедии общего пакета отдельными строками не идут ни у одной стороны.
 * Пакет с неизвестным составом раскрыть нельзя: он остаётся своей строкой.
 */
export const comparableCompositions = (
    catalog: Catalog,
    left: Composition,
    right: Composition,
): [Composition, Composition] => {
    const common = new Set(left.erPackets.filter(packet => right.erPackets.includes(packet)));
    const inCommonPackets = new Set([...common].flatMap(packet => packetErs(catalog, packet)));

    const opened = (composition: Composition): Composition => {
        const own = composition.erPackets.filter(packet => !common.has(packet));
        const ers = new Set([...composition.ers, ...own.flatMap(packet => packetErs(catalog, packet))]);
        return {
            ...composition,
            erPackets: composition.erPackets.filter(
                packet => common.has(packet) || packetErs(catalog, packet).length === 0,
            ),
            ers: [...ers].filter(code => !inCommonPackets.has(code)),
        };
    };

    return [opened(left), opened(right)];
};
