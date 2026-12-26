import { describe, expect, it } from 'vitest';
import oldInit from '../__fixtures__/oldinit.json';
import { catalogFromOldInit } from '../adapters/from-oldinit';
import { resolveRefsForBuildParams, supplyForAccessKind } from '../compatibility-matrix';
import { makeCustomSupplyCode, resolveSupply } from '../custom-od.util';

const catalog = catalogFromOldInit(oldInit);

describe('resolveRefsForBuildParams', () => {
    it('новая сборка: первый комплект линейки и поставка нужного вида', () => {
        const refs = resolveRefsForBuildParams(
            catalog,
            { complectType: 'prof', supplyKind: 'proxima' },
            null,
        );
        expect(refs).not.toBeNull();
        expect(catalog.complects.byCode[refs!.complectCode]?.type).toBe('prof');
        expect(resolveSupply(catalog, refs!.supplyCode)?.type).toBe('proxima');
    });

    it('та же линейка — комплект сохраняется, другой доступ — поставка меняется', () => {
        const base = resolveRefsForBuildParams(
            catalog,
            { complectType: 'prof', supplyKind: 'internet' },
            null,
        )!;
        const lastProf = catalog.complects.prof.at(-1)!;
        const next = resolveRefsForBuildParams(
            catalog,
            { complectType: 'prof', supplyKind: 'proxima' },
            { ...base, complectCode: lastProf.code },
        );
        expect(next?.complectCode).toBe(lastProf.code);
        expect(resolveSupply(catalog, next!.supplyCode)?.type).toBe('proxima');
    });

    it('смена линейки сбрасывает комплект на линейку параметров', () => {
        const prof = catalog.complects.prof[0]!;
        const next = resolveRefsForBuildParams(
            catalog,
            { complectType: 'universal', supplyKind: 'internet' },
            { complectCode: prof.code },
        );
        expect(catalog.complects.byCode[next!.complectCode]?.type).toBe(
            'universal',
        );
    });

    it('X-ОД того же вида доступа сохраняется', () => {
        const custom = makeCustomSupplyCode('internet', 37);
        const next = resolveRefsForBuildParams(
            catalog,
            { complectType: 'prof', supplyKind: 'internet' },
            { supplyCode: custom },
        );
        expect(next?.supplyCode).toBe(custom);
    });

    it('вид на старте сменили: поставка нового вида с тем же числом ОД', () => {
        const toProxima = resolveRefsForBuildParams(
            catalog,
            { complectType: 'prof', supplyKind: 'proxima' },
            { supplyCode: 'internet_5' },
        );
        expect(toProxima?.supplyCode).toBe('proxima_5');

        const toInternet = resolveRefsForBuildParams(
            catalog,
            { complectType: 'prof', supplyKind: 'internet' },
            { supplyCode: 'proxima_5' },
        );
        expect(toInternet?.supplyCode).toBe('internet_5');
    });
});

describe('supplyForAccessKind: поставка под вид доступа (решение владельца 25.12.2026)', () => {
    it('в фикстуре первой Проксимой стоит Флэш: подбор по числу ОД её обходит', () => {
        expect(catalog.supplies.items.find(item => item.type === 'proxima')?.code).toBe('proxima_flash');
        expect(supplyForAccessKind(catalog, 'prof', 'internet_1', 'proxima')).toBe('proxima_1');
    });

    it.each([
        ['internet_2', 'proxima', 'proxima_2'],
        ['internet_50', 'proxima', 'proxima_50'],
        ['proxima_10', 'internet', 'internet_10'],
        ['proxima_flash', 'internet', 'internet_1'],
        ['proxima_local', 'internet', 'internet_1'],
    ] as const)('%s → %s: %s', (from, kind, expected) => {
        expect(supplyForAccessKind(catalog, 'prof', from, kind)).toBe(expected);
    });

    it('Стандартная (0 ОД) у Универсала: самая малая обычная Проксима', () => {
        expect(supplyForAccessKind(catalog, 'universal', 'internet_std', 'proxima')).toBe('proxima_1');
    });

    it('X-ОД остаётся X-ОД с тем же числом', () => {
        expect(supplyForAccessKind(catalog, 'prof', makeCustomSupplyCode('internet', 7), 'proxima')).toBe(
            makeCustomSupplyCode('proxima', 7),
        );
    });

    it('тот же вид доступа: поставка прежняя, если линейке она доступна', () => {
        expect(supplyForAccessKind(catalog, 'prof', 'proxima_flash', 'proxima')).toBe('proxima_flash');
        expect(supplyForAccessKind(catalog, 'universal', 'internet_std', 'internet')).toBe('internet_std');
        // у ПРОФ Стандартной нет
        expect(supplyForAccessKind(catalog, 'prof', 'internet_std', 'internet')).toBe('internet_1');
    });

    it('прежней поставки нет: первая обычная поставка вида, без Флэш и Стандартной', () => {
        expect(supplyForAccessKind(catalog, 'prof', null, 'internet')).toBe('internet_1');
        expect(supplyForAccessKind(catalog, 'prof', null, 'proxima')).toBe('proxima_1');
        expect(supplyForAccessKind(catalog, 'universal', null, 'internet')).toBe('internet_1');
    });

    it('поставки с тем же числом ОД нет: ближайшая по числу ОД, не самая малая', () => {
        const without = (codes: string[]) => ({
            ...catalog,
            supplies: { ...catalog.supplies, items: catalog.supplies.items.filter(item => !codes.includes(item.code)) },
        });
        // у Проксимы 1, 2, 3, 10…: к 5 ближе 3
        expect(supplyForAccessKind(without(['proxima_5']), 'prof', 'internet_5', 'proxima')).toBe('proxima_3');
        // к 20 одинаково близки 10 и 30: берётся меньшее
        expect(supplyForAccessKind(without(['proxima_20']), 'prof', 'internet_20', 'proxima')).toBe('proxima_10');
    });

    it('Стандартная узнаётся и по коду: с ненулевым числом ОД в подбор не идёт', () => {
        const stdWithUsers = {
            ...catalog,
            supplies: {
                ...catalog.supplies,
                items: catalog.supplies.items.map(item => (item.code === 'internet_std' ? { ...item, usersQuantity: 1 } : item)),
            },
        };
        expect(supplyForAccessKind(stdWithUsers, 'universal', 'proxima_1', 'internet')).toBe('internet_1');
        expect(supplyForAccessKind(stdWithUsers, 'universal', null, 'internet')).toBe('internet_1');
    });
});
