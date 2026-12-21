import { describe, expect, it } from 'vitest';
import { KONSTRUCTOR_ROUTE_PATH, ROUTE_KONSTRUCTOR } from '../routes';

describe('маршруты конструктора', () => {
    it('вкладка «Счета» живёт на /invoices', () => {
        expect(KONSTRUCTOR_ROUTE_PATH[ROUTE_KONSTRUCTOR.INVOICES]).toBe('/invoices');
    });

    it('у каждого маршрута свой путь', () => {
        const paths = Object.values(KONSTRUCTOR_ROUTE_PATH);
        expect(new Set(paths).size).toBe(paths.length);
    });
});
