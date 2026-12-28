import { describe, expect, it } from 'vitest';
import { BITRIX_FLOW_SURFACE, EXPRESS_INVOICE_SURFACE, ROUTE_KONSTRUCTOR } from '@/modules/shared/lib/routing';
import { resolveFlowBack } from '../flow-back.util';

const back = (pathname: string, patch: Partial<Parameters<typeof resolveFlowBack>[0]> = {}) =>
    resolveFlowBack({
        pathname,
        surface: BITRIX_FLOW_SURFACE,
        ret: { from: null, back: null },
        hasMainRow: true,
        ...patch,
    });

describe('единственная «Назад» строки шагов', () => {
    it.each([
        ['/params', ROUTE_KONSTRUCTOR.START],
        ['/complect', ROUTE_KONSTRUCTOR.PARAMS],
        ['/prices', ROUTE_KONSTRUCTOR.COMPLECT],
        ['/document', ROUTE_KONSTRUCTOR.PRICES],
        ['/document/offer', ROUTE_KONSTRUCTOR.DOCUMENT],
        ['/document/contract', ROUTE_KONSTRUCTOR.DOCUMENT],
    ])('%s', (pathname, route) => {
        expect(back(pathname)).toEqual({ route, from: null });
    });

    it('форма счёта возвращает туда, откуда пришли, со своим шагом вкладки', () => {
        expect(back('/invoices/new')).toEqual({ route: ROUTE_KONSTRUCTOR.DOCUMENT, from: null });
        expect(
            back('/invoices/new', { ret: { from: ROUTE_KONSTRUCTOR.INVOICES, back: ROUTE_KONSTRUCTOR.COMPLECT } }),
        ).toEqual({ route: ROUTE_KONSTRUCTOR.INVOICES, from: ROUTE_KONSTRUCTOR.COMPLECT });
    });

    it('экспресс-счёт: со счёта на параметры, с параметров на старт', () => {
        const surface = EXPRESS_INVOICE_SURFACE;
        expect(back('/express/invoice', { surface })?.route).toBe(ROUTE_KONSTRUCTOR.EXPRESS_PARAMS);
        expect(back('/express/params', { surface })?.route).toBe(ROUTE_KONSTRUCTOR.START);
    });

    it('публичная версия: с первого шага возвращаться некуда', () => {
        const surface = { ...BITRIX_FLOW_SURFACE, basePath: '/p/abc', hasStartScreen: false };
        expect(back('/p/abc/params', { surface })).toBeNull();
        expect(back('/p/abc/complect', { surface })?.route).toBe(ROUTE_KONSTRUCTOR.PARAMS);
    });
});
