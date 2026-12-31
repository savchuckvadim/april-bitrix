import { describe, expect, it } from 'vitest';
import { catalog, compositionOf, garantRowOf, syncedGeneral } from '../../document-payload/lib/__fixtures__/two-garant-set';
import { serializeV2 } from '../../snapshot/lib/v2/serialize';
import { periodBuildOf } from './period-build.util';

const general = syncedGeneral([garantRowOf('general_main', 'main', 'buh', compositionOf('buh'))]);

const live = {
    ...serializeV2({
        state: {
            regionCode: 'stv',
            contractCode: 'abonYear',
            supplyCode: 'internet_5',
            general,
            alternative: [],
            templateId: 7,
            rqId: 3,
            pdf: null,
            withTax: false,
        },
        dealId: 1,
        domain: 'gsr.bitrix24.ru',
        userId: 5,
        serviceSmartId: 77,
        savedAt: '2026-12-31T00:00:00.000Z',
    }),
    documents: { contractFields: { contract_start: '2027-01-01' } },
};

describe('periodBuildOf', () => {
    it('набор варианта: состав, регион и цены со слепка, остальное слепка периода в него не идёт', () => {
        const { variantSmartId, snapshot } = periodBuildOf(5001, live, catalog);

        expect(variantSmartId).toBe(5001);
        expect(snapshot).toMatchObject({ regionCode: 'stv', supplyCode: 'internet_5', general, templateId: 7, rqId: 3 });
        // автор и элемент периода: по элементу запись узнаётся как вариант следующего периода
        expect(snapshot).toMatchObject({ userId: null, serviceSmartId: null });
        expect(Object.keys(snapshot)).not.toEqual(expect.arrayContaining(['savedAt']));
        expect(snapshot).not.toHaveProperty('documents');
        expect(snapshot).not.toHaveProperty('invoiceNumberOwner');
    });

    it('товарные строки в виде, который принимает элемент варианта', () => {
        const { productRows } = periodBuildOf(5001, live, catalog);

        expect(productRows).toHaveLength(general.rows.length);
        expect(productRows[0]).toMatchObject({ price: general.rows[0]!.price.current, quantity: 1 });
    });
});
