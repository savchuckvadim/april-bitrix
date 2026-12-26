import { describe, expect, it } from 'vitest';
import {
    invoiceIssueBack,
    invoiceIssueShowsSteps,
    invoicesBack,
    issuedReturnPoint,
} from '../invoice-return.util';
import {
    invoicesTabFrom,
    parseInvoiceReturn,
    withReturnPoint,
    type ReturnPoint,
} from '../return-point.util';
import { ROUTE_KONSTRUCTOR } from '../routes';

const deal = { hasMainRow: true, isExpressStep: false, back: null };
const flow = { isExpressActive: false };
const sources = (...points: (ReturnPoint | null)[]) => points;

describe('«Назад» формы «Выставить счёт»', () => {
    it('ведёт туда, откуда пришли, и называет место', () => {
        expect(invoiceIssueBack({ ...deal, from: ROUTE_KONSTRUCTOR.PRICES })).toEqual({
            route: ROUTE_KONSTRUCTOR.PRICES,
            from: null,
            label: 'К ценам',
        });
        expect(invoiceIssueBack({ ...deal, from: ROUTE_KONSTRUCTOR.DOCUMENT })).toEqual({
            route: ROUTE_KONSTRUCTOR.DOCUMENT,
            from: null,
            label: 'К документам',
        });
        expect(invoiceIssueBack({ ...deal, hasMainRow: false, from: ROUTE_KONSTRUCTOR.START })).toEqual({
            route: ROUTE_KONSTRUCTOR.START,
            from: null,
            label: 'К началу',
        });
        expect(invoiceIssueBack({ ...deal, from: ROUTE_KONSTRUCTOR.COMPLECT }).label).toBe('К комплекту');
        expect(invoiceIssueBack({ ...deal, from: ROUTE_KONSTRUCTOR.PARAMS }).label).toBe('К параметрам');
    });

    it('во вкладку «Счета» — с шагом, с которого её открыли', () => {
        expect(
            invoiceIssueBack({ ...deal, from: ROUTE_KONSTRUCTOR.INVOICES, back: ROUTE_KONSTRUCTOR.COMPLECT }),
        ).toEqual({ route: ROUTE_KONSTRUCTOR.INVOICES, from: ROUTE_KONSTRUCTOR.COMPLECT, label: 'К счетам' });
        expect(invoiceIssueBack({ ...deal, from: ROUTE_KONSTRUCTOR.INVOICES })).toEqual({
            route: ROUTE_KONSTRUCTOR.INVOICES,
            from: null,
            label: 'К счетам',
        });
    });

    it('без источника: к документам при собранной главной строке, иначе на старт', () => {
        expect(invoiceIssueBack({ ...deal, from: null })).toEqual({
            route: ROUTE_KONSTRUCTOR.DOCUMENT,
            from: null,
            label: 'К документам',
        });
        expect(invoiceIssueBack({ ...deal, hasMainRow: false, from: null })).toEqual({
            route: ROUTE_KONSTRUCTOR.START,
            from: null,
            label: 'К началу',
        });
    });

    it('у экспресс-счёта — на его шаг «Параметры», источник не важен', () => {
        for (const from of sources(null, ROUTE_KONSTRUCTOR.DOCUMENT, ROUTE_KONSTRUCTOR.INVOICES)) {
            expect(invoiceIssueBack({ from, back: null, hasMainRow: true, isExpressStep: true })).toEqual({
                route: ROUTE_KONSTRUCTOR.EXPRESS_PARAMS,
                from: null,
                label: 'К параметрам',
            });
        }
    });
});

describe('«Назад» вкладки «Счета»', () => {
    it('со сборкой — «К сборке» на шаг, откуда пришли', () => {
        expect(invoicesBack({ ...flow, from: ROUTE_KONSTRUCTOR.COMPLECT, hasMainRow: true })).toEqual({
            route: ROUTE_KONSTRUCTOR.COMPLECT,
            from: null,
            label: 'К сборке',
        });
        expect(invoicesBack({ ...flow, from: ROUTE_KONSTRUCTOR.DOCUMENT, hasMainRow: true }).route).toBe(
            ROUTE_KONSTRUCTOR.DOCUMENT,
        );
    });

    it('со сборкой без шага — на «Цены»', () => {
        for (const from of sources(null, ROUTE_KONSTRUCTOR.START, ROUTE_KONSTRUCTOR.INVOICES)) {
            expect(invoicesBack({ ...flow, from, hasMainRow: true })).toMatchObject({
                route: ROUTE_KONSTRUCTOR.PRICES,
                label: 'К сборке',
            });
        }
    });

    it('без сборки — на старт, откуда бы ни пришли', () => {
        for (const from of sources(null, ROUTE_KONSTRUCTOR.PRICES, ROUTE_KONSTRUCTOR.START)) {
            expect(invoicesBack({ ...flow, from, hasMainRow: false })).toMatchObject({
                route: ROUTE_KONSTRUCTOR.START,
                label: 'К началу',
            });
        }
    });
});

describe('круг «вкладка → форма → вкладка» не теряет шаг', () => {
    it('вкладка, открытая с «Комплекта», после формы снова ведёт «К сборке» на «Комплект»', () => {
        // вкладка ?from=complect → «Выставить счёт» → ?from=invoices&back=complect
        const formReturn = { from: ROUTE_KONSTRUCTOR.INVOICES, back: ROUTE_KONSTRUCTOR.COMPLECT } as const;
        // выдача и «К счетам» передают вкладке её шаг
        const journalFrom = issuedReturnPoint(formReturn);
        expect(journalFrom).toBe(ROUTE_KONSTRUCTOR.COMPLECT);
        expect(invoicesBack({ ...flow, from: journalFrom, hasMainRow: true }).route).toBe(ROUTE_KONSTRUCTOR.COMPLECT);
        // «Назад» формы ведёт во вкладку с тем же шагом
        expect(invoiceIssueBack({ ...formReturn, hasMainRow: true, isExpressStep: false }).from).toBe(
            ROUTE_KONSTRUCTOR.COMPLECT,
        );
    });

    it('шаг потока формы передаётся, старт и пустая вкладка — нет', () => {
        expect(issuedReturnPoint({ from: ROUTE_KONSTRUCTOR.DOCUMENT, back: null })).toBe(ROUTE_KONSTRUCTOR.DOCUMENT);
        expect(issuedReturnPoint({ from: ROUTE_KONSTRUCTOR.PRICES, back: null })).toBe(ROUTE_KONSTRUCTOR.PRICES);
        expect(issuedReturnPoint({ from: ROUTE_KONSTRUCTOR.INVOICES, back: null })).toBeNull();
        expect(issuedReturnPoint({ from: ROUTE_KONSTRUCTOR.START, back: null })).toBeNull();
        expect(issuedReturnPoint({ from: null, back: null })).toBeNull();
    });
});

describe('круг «экспресс → вкладка → назад»', () => {
    const express = { isExpressActive: true };

    it('шапка с шага экспресса открывает вкладку с этим шагом, «Назад» ведёт туда же', () => {
        const journalFrom = invoicesTabFrom('/express/invoice', '');
        expect(invoicesBack({ ...express, from: journalFrom, hasMainRow: true })).toEqual({
            route: ROUTE_KONSTRUCTOR.EXPRESS_INVOICE,
            from: null,
            label: 'К экспресс-счёту',
        });
        // строки ещё нет (параметры не применены): всё равно к экспресс-счёту, не на старт
        expect(invoicesBack({ ...express, from: ROUTE_KONSTRUCTOR.EXPRESS_PARAMS, hasMainRow: false }).route).toBe(
            ROUTE_KONSTRUCTOR.EXPRESS_PARAMS,
        );
    });

    it('форма из такой вкладки несёт шаг экспресса сквозь себя и возвращает его вкладке', () => {
        const formReturn = parseInvoiceReturn(new URLSearchParams(withReturnPoint('', ROUTE_KONSTRUCTOR.INVOICES, ROUTE_KONSTRUCTOR.EXPRESS_PARAMS)));
        expect(formReturn).toEqual({ from: ROUTE_KONSTRUCTOR.INVOICES, back: ROUTE_KONSTRUCTOR.EXPRESS_PARAMS });
        expect(invoiceIssueBack({ ...formReturn, hasMainRow: true, isExpressStep: false })).toEqual({
            route: ROUTE_KONSTRUCTOR.INVOICES,
            from: ROUTE_KONSTRUCTOR.EXPRESS_PARAMS,
            label: 'К счетам',
        });
        expect(issuedReturnPoint(formReturn)).toBe(ROUTE_KONSTRUCTOR.EXPRESS_PARAMS);
        // такая форма идёт без степпера полного потока
        expect(invoiceIssueShowsSteps({ ...formReturn, hadBuild: false })).toBe(false);
    });

    it('экспресс закончен (счёт выдан) — шаг экспресса больше не цель: «К сборке» на «Цены»', () => {
        expect(invoicesBack({ ...flow, from: ROUTE_KONSTRUCTOR.EXPRESS_INVOICE, hasMainRow: true })).toEqual({
            route: ROUTE_KONSTRUCTOR.PRICES,
            from: null,
            label: 'К сборке',
        });
    });
});

describe('степпер над формой счёта', () => {
    it('есть, когда пришли с шага сборки (и через вкладку) или у сделки была сборка', () => {
        expect(invoiceIssueShowsSteps({ from: ROUTE_KONSTRUCTOR.DOCUMENT, back: null, hadBuild: false })).toBe(true);
        expect(
            invoiceIssueShowsSteps({ from: ROUTE_KONSTRUCTOR.INVOICES, back: ROUTE_KONSTRUCTOR.PRICES, hadBuild: false }),
        ).toBe(true);
        expect(invoiceIssueShowsSteps({ from: ROUTE_KONSTRUCTOR.INVOICES, back: null, hadBuild: true })).toBe(true);
        expect(invoiceIssueShowsSteps({ from: null, back: null, hadBuild: true })).toBe(true);
    });

    it('быстрый счёт в пустой сделке из вкладки — без шагов', () => {
        expect(invoiceIssueShowsSteps({ from: ROUTE_KONSTRUCTOR.INVOICES, back: null, hadBuild: false })).toBe(false);
        expect(invoiceIssueShowsSteps({ from: null, back: null, hadBuild: false })).toBe(false);
    });
});
