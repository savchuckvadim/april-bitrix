import { describe, expect, it } from 'vitest';
import oldInit from '../../../catalog/lib/__fixtures__/oldinit.json';
import { catalogFromOldInit } from '../../../catalog';
import { defaultComposition, type AlertLevels, type Composition } from '../../../composition';
import type { KRow, RowRole, RowSet } from '../../model/types';
import { buildGarantRow } from '../row';
import { createSet, findBuildErrors, upsertRow } from '../set';

/**
 * Ошибки сборки собираются по всем Гарантам: главному, дополнительным и в
 * наборах для сравнения. У чужого главному товара видно, где он стоит.
 */
const catalog = catalogFromOldInit(oldInit);
const buh = catalog.complects.byCode['buh']!;
const context = { regionCode: 'stv', withTax: false };
const RED: AlertLevels = { filling: 'errors', lt: 'errors' };
const CLOSED: AlertLevels = { filling: 'block', lt: 'errors' };

/** Без инфоблоков вес не сходится с эталоном: ошибка наполнения */
const broken: Composition = { ...defaultComposition(buh), infoblocks: [], ers: [], erPackets: [], ersInPacket: [] };

const rowOf = (setId: string, key: string, role: RowRole, composition: Composition): KRow =>
    buildGarantRow({
        catalog,
        regionCode: 'stv',
        withTax: false,
        key,
        setId,
        role,
        complectCode: 'buh',
        supplyCode: 'internet_1',
        contractCode: 'internet',
        composition,
        quantity: 1,
    })!;

const setOf = (id: string, kind: RowSet['kind'], ...rows: KRow[]): RowSet => rows.reduce(upsertRow, createSet(id, kind));

const codesOf = (set: RowSet, levels: AlertLevels, alternative: RowSet[] = []) =>
    findBuildErrors({ general: set, alternative, context, catalog, levels }).map(error => error.code);

describe('ошибки сборки', () => {
    const general = setOf('general', 'general', rowOf('general', 'main', 'main', broken));

    it('строгость «предупреждения» — красного нет', () => {
        expect(codesOf(general, { filling: 'warnings', lt: 'warnings' })).toEqual([]);
    });

    it('красное только у своей группы', () => {
        expect(codesOf(general, RED)).toContain('weight/mismatch');
        expect(codesOf(general, { filling: 'warnings', lt: 'errors' })).not.toContain('weight/mismatch');
    });

    it('«ошибки» шаги не закрывают, «не пропускать» закрывает', () => {
        const closes = (levels: AlertLevels) =>
            findBuildErrors({ general, alternative: [], context, catalog, levels }).find(
                error => error.code === 'weight/mismatch',
            )?.closesSteps;
        expect(closes(RED)).toBe(false);
        expect(closes(CLOSED)).toBe(true);
    });

    it('«Без правил»: ошибка видна, шаги открыты', () => {
        const free = setOf('general', 'general', rowOf('general', 'main', 'main', { ...broken, mode: 'free' }));
        const [error] = findBuildErrors({ general: free, alternative: [], context, catalog, levels: CLOSED });
        expect(error).toMatchObject({ code: 'weight/mismatch', closesSteps: false });
    });

    it('место: главный без подписи, доп. товар по названию, сравнение по номеру набора', () => {
        const errors = findBuildErrors({
            general: setOf(
                'general',
                'general',
                rowOf('general', 'main', 'main', broken),
                rowOf('general', 'second', 'additional', broken),
            ),
            alternative: [
                setOf('alt_1', 'alternative', rowOf('alt_1', 'alt_1_a', 'comparison', broken)),
                setOf(
                    'alt_2',
                    'alternative',
                    rowOf('alt_2', 'alt_2_a', 'comparison', broken),
                    rowOf('alt_2', 'alt_2_b', 'comparison', broken),
                ),
            ],
            context,
            catalog,
            levels: RED,
        }).filter(error => error.code === 'weight/mismatch');

        const name = rowOf('general', 'main', 'main', broken).names.shortName;
        expect(errors.map(error => [error.rowKey, error.place, error.isMainRow])).toEqual([
            ['main', null, true],
            ['second', `«${name}»`, false],
            ['alt_1_a', 'Набор 1', false],
            ['alt_2_a', `Набор 2, «${name}»`, false],
            ['alt_2_b', `Набор 2, «${name}»`, false],
        ]);
        expect(new Set(errors.map(error => error.id)).size).toBe(errors.length);
    });

    it('где исправлять: наполнение главного на «Комплекте», остальное на «Ценах»', () => {
        const errors = findBuildErrors({
            general: setOf(
                'general',
                'general',
                rowOf('general', 'main', 'main', { ...broken, academy: 'academy_2' }),
                rowOf('general', 'second', 'additional', broken),
            ),
            alternative: [setOf('alt_1', 'alternative', rowOf('alt_1', 'alt_1_a', 'comparison', broken))],
            context,
            catalog,
            levels: CLOSED,
        });
        const placeOf = (rowKey: string, code: string) =>
            errors.find(error => error.rowKey === rowKey && error.code === code)?.fixedOn;

        expect(placeOf('main', 'weight/mismatch')).toBe('complect');
        expect(placeOf('main', 'academy/term-mismatch')).toBe('prices');
        expect(placeOf('second', 'weight/mismatch')).toBe('prices');
        expect(placeOf('alt_1_a', 'weight/mismatch')).toBe('prices');
    });

    it('платный Legal Tech считается на набор: вес складывается из всех Гарантов', () => {
        const paid = (...codes: string[]): Composition => ({ ...defaultComposition(buh), ltInPacket: codes });
        const ltErrors = (...rows: KRow[]) =>
            findBuildErrors({
                general: setOf('general', 'general', ...rows),
                alternative: [],
                context,
                catalog,
                levels: { filling: 'warnings', lt: 'block' },
            }).map(error => [error.rowKey, error.code, error.fixedOn]);

        // по одному сервису веса 1 у каждого: порознь пакета нет, вместе вес 2 — пакет собран
        expect(
            ltErrors(
                rowOf('general', 'main', 'main', paid('ltsut')),
                rowOf('general', 'second', 'additional', paid('ltdisk')),
            ),
        ).toEqual([]);
        // вместе вес 3: пакета нет, ошибка одна и стоит у первого товара с платным LT
        expect(
            ltErrors(
                rowOf('general', 'main', 'main', paid()),
                rowOf('general', 'second', 'additional', paid('ltsut', 'ltdisk')),
                rowOf('general', 'third', 'additional', paid('ltconnect')),
            ),
        ).toEqual([['second', 'lt/invalid-packet-weight', 'prices']]);
    });

    it('товар без комплекта в каталоге (старый слепок) пропускается', () => {
        const row = rowOf('general', 'main', 'main', { ...broken, complectCode: 'нет такого' });
        expect(codesOf(setOf('general', 'general', row), RED)).toEqual([]);
    });
});
