import { describe, expect, it } from 'vitest';
import type { Composition } from '../../../composition';
import type { RowSet } from '../../../row-set';
import type { DocComparisonSide, DocGroupType } from '../../model/dto';
import {
    catalog,
    comparisonRowOf,
    compositionOf,
    garantRowOf,
    syncedAlternative,
    syncedGeneral,
} from '../__fixtures__/two-garant-set';
import { buildComplectsComparison } from '../build-complects-comparison';
import { comparableCompositions } from '../comparable-compositions.util';

/** Таблица сравнения двух наполнений: стороны запроса и раскрытие пакетов энциклопедий. */

const erOf = (packet: string): string[] => catalog.infoblocks[packet]?.children ?? [];

const buhErs = erOf('perbuh');
const urErs = erOf('perur');

const withPackets = (complectCode: string, erPackets: string[], ers: string[] = []): Composition =>
    compositionOf(complectCode, { erPackets, ers, ersInPacket: erPackets.flatMap(erOf) });

const generalOf = (composition: Composition | undefined = compositionOf('buh')): RowSet =>
    syncedGeneral([garantRowOf('general_main', 'main', 'buh', composition)]);

const alternativeOf = (composition: Composition | undefined = compositionOf('ur')): RowSet =>
    syncedAlternative('alt_1', [comparisonRowOf('alt_1_row', 'alt_1', 'ur', composition)]);

const sidesOf = (general: RowSet, alternative: RowSet): [DocComparisonSide, DocComparisonSide] => {
    const sides = buildComplectsComparison(catalog, general, alternative);
    if (!sides || sides.length !== 2) throw new Error('Сторон таблицы должно быть две');
    return [sides[0]!, sides[1]!];
};

const codesOf = (side: DocComparisonSide, type: DocGroupType): string[] =>
    side.complect.find(group => group.type === type)?.value.flatMap(block => block.code ?? []) ?? [];

describe('comparableCompositions: пакеты энциклопедий', () => {
    it('в каталоге теста у пакетов есть состав', () => {
        expect(buhErs.length).toBeGreaterThan(0);
        expect(urErs.length).toBeGreaterThan(0);
    });

    it('пакет есть у обеих сторон — остаётся пакетом, его энциклопедии отдельно не идут', () => {
        const [left, right] = comparableCompositions(
            catalog,
            withPackets('buh', ['perbuh']),
            withPackets('ur', ['perbuh'], [buhErs[0]!]),
        );
        expect(left.erPackets).toEqual(['perbuh']);
        expect(right.erPackets).toEqual(['perbuh']);
        expect(left.ers).toEqual([]);
        expect(right.ers).toEqual([]);
    });

    it('пакет есть только у одной стороны — раскрыт в энциклопедии, у другой они остаются отдельными', () => {
        const [left, right] = comparableCompositions(
            catalog,
            withPackets('buh', ['perbuh']),
            withPackets('ur', [], [buhErs[0]!]),
        );
        expect(left.erPackets).toEqual([]);
        expect([...left.ers].sort()).toEqual([...new Set(buhErs)].sort());
        expect(right.ers).toEqual([buhErs[0]]);
    });

    it('общий и свой пакеты вместе: общий пакетом, свой раскрыт без энциклопедий общего', () => {
        const [left, right] = comparableCompositions(
            catalog,
            withPackets('buh', ['perbuh', 'perur']),
            withPackets('ur', ['perbuh']),
        );
        expect(left.erPackets).toEqual(['perbuh']);
        expect([...left.ers].sort()).toEqual([...new Set(urErs)].filter(code => !buhErs.includes(code)).sort());
        expect(right.erPackets).toEqual(['perbuh']);
        expect(right.ers).toEqual([]);
    });

    it('состав пакета каталогу неизвестен — пакет остаётся своей строкой', () => {
        const [left] = comparableCompositions(
            catalog,
            compositionOf('buh', { erPackets: ['no_such_packet'], ers: ['any_er'], ersInPacket: [] }),
            withPackets('ur', []),
        );
        expect(left.erPackets).toEqual(['no_such_packet']);
        expect(left.ers).toEqual(['any_er']);
    });
});

describe('buildComplectsComparison: стороны таблицы', () => {
    it('слева общий набор, справа набор для сравнения: название, поставка, наполнение, итог', () => {
        const general = generalOf(compositionOf('buh', { infoblocks: ['rus', 'bbu'] }));
        const alternative = alternativeOf(compositionOf('ur', { infoblocks: ['rus', 'ntss'] }));
        const [left, right] = sidesOf(general, alternative);

        expect(left.title).toBe(catalog.complects.byCode.buh?.fullTitle);
        expect(right.title).toBe(catalog.complects.byCode.ur?.fullTitle);
        expect(left.supplyName).toBe(right.supplyName);
        expect(left.supplyName).toBeTruthy();
        expect(codesOf(left, 'npa')).toContain('rus');
        expect(codesOf(right, 'npa')).toContain('rus');
        expect(right.complect.flatMap(group => group.value.map(block => block.code))).not.toContain('bbu');
        expect(left.total?.price.sum).toBe(general.rows.reduce((sum, row) => sum + row.price.sum, 0));
        expect(right.total?.price.sum).toBe(alternative.rows.reduce((sum, row) => sum + row.price.sum, 0));
        expect(left.total?.contract.name).toBeTruthy();
    });

    it('в наборе несколько комплектов — в названии они через « + », наполнение общее', () => {
        const general = syncedGeneral([
            garantRowOf('general_main', 'main', 'buh', compositionOf('buh', { infoblocks: ['rus', 'bbu'] })),
            garantRowOf('general_additional', 'additional', 'ur', compositionOf('ur', { infoblocks: ['rus', 'ntss'] })),
        ]);
        const [left] = sidesOf(general, alternativeOf());
        expect(left.title).toBe(
            [catalog.complects.byCode.buh?.fullTitle, catalog.complects.byCode.ur?.fullTitle].join(' + '),
        );
        const blocks = left.complect.flatMap(group => group.value.map(block => block.code));
        expect(blocks).toEqual(expect.arrayContaining(['rus', 'bbu', 'ntss']));
        expect(blocks.filter(code => code === 'rus')).toHaveLength(1);
    });

    it('своё название строки с «Цен» стоит в шапке таблицы', () => {
        const general = generalOf();
        const named: RowSet = {
            ...general,
            rows: general.rows.map(row =>
                row.role === 'main'
                    ? { ...row, names: { ...row.names, alternativeName: 'Гарант для главного бухгалтера' } }
                    : row,
            ),
        };
        const [left] = sidesOf(named, alternativeOf());
        expect(left.title).toBe('Гарант для главного бухгалтера');
    });

    it('пакет одной стороны и отдельная энциклопедия другой приходят одной энциклопедией', () => {
        const shared = buhErs[0]!;
        const [left, right] = sidesOf(
            generalOf(withPackets('buh', ['perbuh'])),
            alternativeOf(withPackets('ur', [], [shared])),
        );
        expect(codesOf(left, 'per')).toEqual([]);
        expect(codesOf(left, 'er')).toContain(shared);
        expect(codesOf(right, 'er')).toEqual([shared]);
    });

    it('у одной из сторон наполнения нет — сравнивать нечего', () => {
        const bareAlternative = syncedAlternative('alt_1', [comparisonRowOf('alt_1_row', 'alt_1', 'ur', undefined)]);
        const bareGeneral = syncedGeneral([garantRowOf('general_main', 'main', 'buh', undefined)]);
        expect(buildComplectsComparison(catalog, generalOf(), bareAlternative)).toBeNull();
        expect(buildComplectsComparison(catalog, bareGeneral, alternativeOf())).toBeNull();
    });
});
