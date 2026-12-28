import { describe, expect, it } from 'vitest';
import type { BuildError } from '@/modules/entities/row-set';
import { ROUTE_KONSTRUCTOR } from '@/modules/shared/lib/routing';
import { routesToFix } from '../closed-documents.util';

/** Экран документов при «не пропускать»: куда идти исправлять, чтобы документы открылись. */
const errorOf = (patch: Partial<BuildError>): BuildError => ({
    id: 'main:weight/mismatch',
    rowKey: 'main',
    code: 'weight/mismatch',
    group: 'filling',
    message: 'Неправильный вес комплекта: 5 вместо 6',
    place: null,
    isMainRow: true,
    fixedOn: 'complect',
    closesSteps: true,
    ...patch,
});

describe('документы, закрытые ошибками состава', () => {
    it('ошибок нет или строгость мягче — документы открыты', () => {
        expect(routesToFix([])).toEqual([]);
        expect(routesToFix([errorOf({ closesSteps: false })])).toEqual([]);
    });

    it('ведёт туда, где ошибку исправляют', () => {
        expect(routesToFix([errorOf({ fixedOn: 'complect' })])).toEqual([ROUTE_KONSTRUCTOR.COMPLECT]);
        expect(routesToFix([errorOf({ fixedOn: 'prices' })])).toEqual([ROUTE_KONSTRUCTOR.PRICES]);
    });

    it('ошибки в двух местах: оба экрана по порядку шагов, каждый один раз', () => {
        const errors = [
            errorOf({ id: 'a', fixedOn: 'prices' }),
            errorOf({ id: 'b', fixedOn: 'complect' }),
            errorOf({ id: 'c', fixedOn: 'prices' }),
        ];
        expect(routesToFix(errors)).toEqual([ROUTE_KONSTRUCTOR.COMPLECT, ROUTE_KONSTRUCTOR.PRICES]);
    });
});
