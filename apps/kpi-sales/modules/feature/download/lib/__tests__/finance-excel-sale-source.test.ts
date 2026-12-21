import { describe, expect, it } from 'vitest';
import type {
    FinanceClosedDeal,
    FinanceClosedReport,
    FinanceHotDeal,
} from '@/modules/entities/finance';
import {
    buildFinanceClosedPayload,
    buildFinanceHotPayload,
} from '../finance-excel.util';

/**
 * Excel «Финансы»: в строках сделок листа «Продажи» — названия источников
 * продажи (бэк ставит их в колонку через запятую); у горячих — нет.
 */
const closedDeal = {
    id: 1,
    title: 'Продажа',
    closeDate: '2026-12-10T00:00:00.000Z',
    companyName: 'ООО Ромашка',
    companyClientType: null,
    contractTypeName: null,
    contractStart: null,
    contractEnd: null,
    monthlyAmount: 10,
    advanceAmount: 100,
    paidMonths: 1,
    quantity: 1,
    expectedContractAmount: 120,
    saleSourceCodes: ['sale_src_xo', 'law_forum'],
    saleSourceNames: ['ХО', 'Юрфорум'],
} as unknown as FinanceClosedDeal;

const report = {
    totals: {
        dealsCount: 1,
        advanceAmount: 100,
        paidMonths: 1,
        monthlyAmount: 10,
        quantity: 1,
        expectedContractAmount: 120,
    },
    employees: [
        {
            assignedId: 7,
            deals: [closedDeal, { ...closedDeal, id: 2, saleSourceCodes: [], saleSourceNames: [] }],
            dealsCount: 2,
            advanceAmount: 200,
            paidMonths: 2,
            monthlyAmount: 20,
            quantity: 2,
            expectedContractAmount: 240,
        },
    ],
} as unknown as FinanceClosedReport;

describe('Excel «Финансы»: источник продажи', () => {
    it('строки «Продаж» несут названия источников; нет — пустой список', () => {
        const payload = buildFinanceClosedPayload(report, [], [], () => null);
        const rows = payload.deals as unknown as { saleSourceNames?: string[] }[];
        expect(rows.map(row => row.saleSourceNames)).toEqual([
            ['ХО', 'Юрфорум'],
            [],
        ]);
    });

    it('у горячих клиентов источника нет', () => {
        const hot = buildFinanceHotPayload(
            [
                {
                    id: 9,
                    assignedId: 7,
                    title: 'Горячий',
                    stageName: 'Счёт',
                    companyName: 'ООО Лютик',
                    companyClientType: null,
                    contractTypeName: null,
                    contractStart: null,
                    contractEnd: null,
                    monthlyAmount: 1,
                    productRowsAmount: 1,
                    paidMonths: 1,
                    quantity: 1,
                    opportunity: 1,
                } as unknown as FinanceHotDeal,
            ],
            'Презентация',
            [],
            () => null,
        );
        expect(hot.deals[0]).not.toHaveProperty('saleSourceNames');
    });
});
