import { describe, expect, it } from 'vitest';
import { productViews } from './cabinet-products';

const view = (code: string, products: Parameters<typeof productViews>[0]) =>
    productViews(products).find(product => product.code === code);

describe('productViews', () => {
    it('частей порталу не заводили — карточки нет', () => {
        expect(productViews([])).toEqual([]);
        expect(productViews(undefined)).toEqual([]);
    });

    it('подключённая часть — без кнопки установки', () => {
        expect(
            view('sales', [{ code: 'sales', status: 'active' }]),
        ).toMatchObject({ active: true, installable: false });
    });

    it('часть заведена, но не стоит — можно установить', () => {
        expect(
            view('sales', [{ code: 'sales', status: 'inactive' }]),
        ).toMatchObject({ active: false, installable: true });
    });

    it('«Сервис» отдельно не ставится, даже если заведён', () => {
        expect(
            view('service', [{ code: 'service', status: 'inactive' }]),
        ).toMatchObject({ active: false, installable: false });
    });
});
