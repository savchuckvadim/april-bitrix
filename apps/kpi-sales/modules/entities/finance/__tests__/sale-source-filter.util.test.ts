import { describe, expect, it } from 'vitest';
import {
    SALE_SOURCE_FILTER_NONE,
    collectSaleSourceOptions,
    matchesSaleSourceFilter,
    saleSourceCaption,
    shouldShowSaleSourceFilter,
} from '../lib/sale-source-filter.util';
import {
    filterClosedReportByTypes,
    filterHotDealsByTypes,
} from '../lib/type-filter.util';
import { FINANCE_TYPE_FILTER_ALL } from '../model/finance-slice';
import type {
    FinanceClosedDeal,
    FinanceClosedReport,
    FinanceHotDeal,
} from '../model';

/**
 * «Финансы → Продажи»: источник продажи — колонка и фильтр «любой из
 * выбранных» плюс «Не указан»; горячих клиентов фильтр не касается.
 */
const deal = (
    id: number,
    codes: string[],
    names: string[] = codes,
): FinanceClosedDeal =>
    ({
        id,
        advanceAmount: 100,
        paidMonths: 1,
        monthlyAmount: 10,
        quantity: 1,
        expectedContractAmount: 120,
        contractTypeCode: null,
        contractTypeName: null,
        companyClientType: null,
        saleSourceCodes: codes,
        saleSourceNames: names,
    }) as unknown as FinanceClosedDeal;

const XO_FORUM = deal(1, ['sale_src_xo', 'law_forum'], ['ХО', 'Юрфорум']);
const FORUM = deal(2, ['law_forum'], ['Юрфорум']);
const NONE = deal(3, []);

const report = (deals: FinanceClosedDeal[]): FinanceClosedReport =>
    ({
        totals: {},
        employees: [
            {
                assignedId: 7,
                deals,
                dealsCount: deals.length,
                advanceAmount: 0,
                paidMonths: 0,
                monthlyAmount: 0,
                quantity: 0,
                expectedContractAmount: 0,
            },
        ],
    }) as unknown as FinanceClosedReport;

const NO_TYPES = {
    contractType: FINANCE_TYPE_FILTER_ALL,
    clientType: FINANCE_TYPE_FILTER_ALL,
};

const ids = (value: FinanceClosedReport): number[] =>
    value.employees.flatMap(employee => employee.deals.map(item => item.id));

describe('фильтр «любой из выбранных»', () => {
    it('ничего не выбрано — все продажи', () => {
        expect(matchesSaleSourceFilter([], [])).toBe(true);
        expect(matchesSaleSourceFilter(['law_forum'], [])).toBe(true);
    });

    it('продажа с несколькими источниками входит в каждый', () => {
        const all = report([XO_FORUM, FORUM, NONE]);
        expect(ids(filterClosedReportByTypes(all, NO_TYPES, ['sale_src_xo']))).toEqual(
            [1],
        );
        expect(ids(filterClosedReportByTypes(all, NO_TYPES, ['law_forum']))).toEqual(
            [1, 2],
        );
    });

    it('«Не указан» — продажи без источника, можно вместе с источником', () => {
        const all = report([XO_FORUM, FORUM, NONE]);
        expect(
            ids(filterClosedReportByTypes(all, NO_TYPES, [SALE_SOURCE_FILTER_NONE])),
        ).toEqual([3]);
        expect(
            ids(
                filterClosedReportByTypes(all, NO_TYPES, [
                    SALE_SOURCE_FILTER_NONE,
                    'sale_src_xo',
                ]),
            ),
        ).toEqual([1, 3]);
    });

    it('итоги сотрудника пересчитаны по отфильтрованным сделкам', () => {
        const filtered = filterClosedReportByTypes(
            report([XO_FORUM, FORUM, NONE]),
            NO_TYPES,
            ['law_forum'],
        );
        expect(filtered.employees[0]?.dealsCount).toBe(2);
        expect(filtered.employees[0]?.advanceAmount).toBe(200);
    });

    it('без фильтров — тот же отчёт (ссылка не меняется)', () => {
        const all = report([XO_FORUM]);
        expect(filterClosedReportByTypes(all, NO_TYPES, [])).toBe(all);
    });

    it('горячие клиенты фильтром источника не режутся', () => {
        const hot = [
            { id: 9, contractTypeCode: null, companyClientType: null },
        ] as unknown as FinanceHotDeal[];
        expect(filterHotDealsByTypes(hot, NO_TYPES)).toBe(hot);
    });
});

describe('колонка и пункты фильтра', () => {
    it('названия через запятую; нет источника — «Не указан»', () => {
        expect(saleSourceCaption(XO_FORUM)).toBe('ХО, Юрфорум');
        expect(saleSourceCaption(NONE)).toBe('Не указан');
        expect(saleSourceCaption({ saleSourceCodes: ['old_src'] })).toBe('old_src');
    });

    it('пункты — встретившиеся источники по названию, последним «Не указан»', () => {
        expect(collectSaleSourceOptions([XO_FORUM, FORUM, NONE])).toEqual([
            { code: 'sale_src_xo', name: 'ХО' },
            { code: 'law_forum', name: 'Юрфорум' },
            { code: SALE_SOURCE_FILTER_NONE, name: 'Не указан' },
        ]);
    });

    it('ни у одной продажи источника нет — фильтра нет', () => {
        expect(collectSaleSourceOptions([NONE])).toEqual([]);
        expect(collectSaleSourceOptions([{}])).toEqual([]);
    });
});

describe('фильтр не прячется, пока выбор действует', () => {
    it('в новом отчёте источников нет, а выбор остался — контрол виден', () => {
        expect(shouldShowSaleSourceFilter([], ['law_forum'])).toBe(true);
        expect(shouldShowSaleSourceFilter([], [SALE_SOURCE_FILTER_NONE])).toBe(true);
    });

    it('выбирать нечего и ничего не выбрано — фильтра нет', () => {
        expect(shouldShowSaleSourceFilter([], [])).toBe(false);
        expect(
            shouldShowSaleSourceFilter([{ code: 'law_forum', name: 'Юрфорум' }], []),
        ).toBe(true);
    });

    it('итоги отчёта фильтр не меняет — как у фильтров типов (подпись это говорит)', () => {
        const all = report([XO_FORUM, FORUM, NONE]);
        const filtered = filterClosedReportByTypes(all, NO_TYPES, ['law_forum']);
        expect(filtered.totals).toBe(all.totals);
        const byType = filterClosedReportByTypes(all, {
            ...NO_TYPES,
            contractType: 'abon',
        });
        expect(byType.totals).toBe(all.totals);
    });
});
