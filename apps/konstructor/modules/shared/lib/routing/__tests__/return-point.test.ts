import { describe, expect, it } from 'vitest';
import {
    invoicesTabFrom,
    isExpressReturnPoint,
    isFlowReturnPoint,
    parseInvoiceReturn,
    parseReturnPoint,
    returnPointOf,
    stepOfReturn,
    withReturnPoint,
} from '../return-point.util';
import { ROUTE_KONSTRUCTOR } from '../routes';

const search = (query: string) => new URLSearchParams(query);

describe('источник «Назад» в адресе (?from=)', () => {
    it('читает только известные источники', () => {
        expect(parseReturnPoint('prices')).toBe(ROUTE_KONSTRUCTOR.PRICES);
        expect(parseReturnPoint('document')).toBe(ROUTE_KONSTRUCTOR.DOCUMENT);
        expect(parseReturnPoint('invoices')).toBe(ROUTE_KONSTRUCTOR.INVOICES);
        expect(parseReturnPoint('start')).toBe(ROUTE_KONSTRUCTOR.START);
        expect(parseReturnPoint('settings')).toBeNull();
        expect(parseReturnPoint('express-params')).toBe(ROUTE_KONSTRUCTOR.EXPRESS_PARAMS);
        expect(parseReturnPoint('express')).toBeNull();
        expect(parseReturnPoint('')).toBeNull();
        expect(parseReturnPoint(null)).toBeNull();
        expect(parseReturnPoint(undefined)).toBeNull();
    });

    it('шаги потока отличает от старта и вкладки', () => {
        expect(isFlowReturnPoint(ROUTE_KONSTRUCTOR.PARAMS)).toBe(true);
        expect(isFlowReturnPoint(ROUTE_KONSTRUCTOR.COMPLECT)).toBe(true);
        expect(isFlowReturnPoint(ROUTE_KONSTRUCTOR.PRICES)).toBe(true);
        expect(isFlowReturnPoint(ROUTE_KONSTRUCTOR.DOCUMENT)).toBe(true);
        expect(isFlowReturnPoint(ROUTE_KONSTRUCTOR.START)).toBe(false);
        expect(isFlowReturnPoint(ROUTE_KONSTRUCTOR.INVOICES)).toBe(false);
        expect(isFlowReturnPoint(ROUTE_KONSTRUCTOR.EXPRESS_INVOICE)).toBe(false);
        expect(isFlowReturnPoint(null)).toBe(false);
        expect(isExpressReturnPoint(ROUTE_KONSTRUCTOR.EXPRESS_PARAMS)).toBe(true);
        expect(isExpressReturnPoint(ROUTE_KONSTRUCTOR.EXPRESS_INVOICE)).toBe(true);
        expect(isExpressReturnPoint(ROUTE_KONSTRUCTOR.PARAMS)).toBe(false);
    });

    it('кладёт источник в адрес; шаг вкладки — только вместе с from=invoices', () => {
        expect(withReturnPoint('/invoices/new', ROUTE_KONSTRUCTOR.DOCUMENT)).toBe('/invoices/new?from=document');
        expect(withReturnPoint('/invoices/new', ROUTE_KONSTRUCTOR.INVOICES, ROUTE_KONSTRUCTOR.COMPLECT)).toBe(
            '/invoices/new?from=invoices&back=complect',
        );
        expect(withReturnPoint('/invoices/new', ROUTE_KONSTRUCTOR.DOCUMENT, ROUTE_KONSTRUCTOR.COMPLECT)).toBe(
            '/invoices/new?from=document',
        );
        expect(withReturnPoint('/invoices', ROUTE_KONSTRUCTOR.PRICES)).toBe('/invoices?from=prices');
        expect(withReturnPoint('/invoices', null)).toBe('/invoices');
        expect(withReturnPoint('/prices')).toBe('/prices');
    });

    it('читает источник формы: back — только из вкладки и только шаг потока', () => {
        expect(parseInvoiceReturn(search('from=invoices&back=complect'))).toEqual({
            from: ROUTE_KONSTRUCTOR.INVOICES,
            back: ROUTE_KONSTRUCTOR.COMPLECT,
        });
        expect(parseInvoiceReturn(search('from=document&back=complect'))).toEqual({
            from: ROUTE_KONSTRUCTOR.DOCUMENT,
            back: null,
        });
        expect(parseInvoiceReturn(search('from=invoices&back=start'))).toEqual({
            from: ROUTE_KONSTRUCTOR.INVOICES,
            back: null,
        });
        expect(parseInvoiceReturn(search('from=invoices&back=express-invoice'))).toEqual({
            from: ROUTE_KONSTRUCTOR.INVOICES,
            back: ROUTE_KONSTRUCTOR.EXPRESS_INVOICE,
        });
        expect(parseInvoiceReturn(search(''))).toEqual({ from: null, back: null });
    });

    it('исходный шаг формы: свой шаг или шаг вкладки, из которой открыта', () => {
        expect(stepOfReturn({ from: ROUTE_KONSTRUCTOR.DOCUMENT, back: null })).toBe(ROUTE_KONSTRUCTOR.DOCUMENT);
        expect(stepOfReturn({ from: ROUTE_KONSTRUCTOR.INVOICES, back: ROUTE_KONSTRUCTOR.COMPLECT })).toBe(
            ROUTE_KONSTRUCTOR.COMPLECT,
        );
        expect(stepOfReturn({ from: ROUTE_KONSTRUCTOR.INVOICES, back: ROUTE_KONSTRUCTOR.EXPRESS_PARAMS })).toBe(
            ROUTE_KONSTRUCTOR.EXPRESS_PARAMS,
        );
        expect(stepOfReturn({ from: ROUTE_KONSTRUCTOR.INVOICES, back: null })).toBeNull();
        expect(stepOfReturn({ from: ROUTE_KONSTRUCTOR.START, back: null })).toBeNull();
        expect(stepOfReturn({ from: null, back: null })).toBeNull();
    });

    it('источник по адресу: шаги полного потока, форма счёта — шаг «Документ», старт', () => {
        expect(returnPointOf('/params')).toBe(ROUTE_KONSTRUCTOR.PARAMS);
        expect(returnPointOf('/complect')).toBe(ROUTE_KONSTRUCTOR.COMPLECT);
        expect(returnPointOf('/prices')).toBe(ROUTE_KONSTRUCTOR.PRICES);
        expect(returnPointOf('/document')).toBe(ROUTE_KONSTRUCTOR.DOCUMENT);
        expect(returnPointOf('/document/offer')).toBe(ROUTE_KONSTRUCTOR.DOCUMENT);
        expect(returnPointOf('/invoices/new')).toBe(ROUTE_KONSTRUCTOR.DOCUMENT);
        expect(returnPointOf('/start')).toBe(ROUTE_KONSTRUCTOR.START);
    });

    it('шаги экспресс-счёта — источник своего шага', () => {
        expect(returnPointOf('/express/params')).toBe(ROUTE_KONSTRUCTOR.EXPRESS_PARAMS);
        expect(returnPointOf('/express/invoice')).toBe(ROUTE_KONSTRUCTOR.EXPRESS_INVOICE);
    });

    it('служебные экраны источником не служат', () => {
        for (const pathname of ['/invoices', '/requisites', '/settings', '/variants', '/', '/express']) {
            expect(returnPointOf(pathname)).toBeNull();
        }
    });
});

describe('шапка «Счета»: с чем открывается вкладка', () => {
    it('с шага потока и старта — этот шаг', () => {
        expect(invoicesTabFrom('/complect', '')).toBe(ROUTE_KONSTRUCTOR.COMPLECT);
        expect(invoicesTabFrom('/document/offer', '')).toBe(ROUTE_KONSTRUCTOR.DOCUMENT);
        expect(invoicesTabFrom('/start', '')).toBe(ROUTE_KONSTRUCTOR.START);
    });

    it('с формы счёта — исходный шаг формы, в том числе пришедший сквозь вкладку', () => {
        expect(invoicesTabFrom('/invoices/new', '?from=document')).toBe(ROUTE_KONSTRUCTOR.DOCUMENT);
        expect(invoicesTabFrom('/invoices/new', '?from=invoices&back=complect')).toBe(ROUTE_KONSTRUCTOR.COMPLECT);
        expect(invoicesTabFrom('/invoices/new', '?from=invoices')).toBeNull();
        expect(invoicesTabFrom('/invoices/new', '')).toBeNull();
    });

    it('с экспресс-счёта — его шаг, со служебных экранов — без шага', () => {
        expect(invoicesTabFrom('/express/invoice', '')).toBe(ROUTE_KONSTRUCTOR.EXPRESS_INVOICE);
        expect(invoicesTabFrom('/express/params', '')).toBe(ROUTE_KONSTRUCTOR.EXPRESS_PARAMS);
        expect(invoicesTabFrom('/invoices/new', '?from=invoices&back=express-params')).toBe(ROUTE_KONSTRUCTOR.EXPRESS_PARAMS);
        expect(invoicesTabFrom('/requisites', '?from=prices')).toBeNull();
    });
});
