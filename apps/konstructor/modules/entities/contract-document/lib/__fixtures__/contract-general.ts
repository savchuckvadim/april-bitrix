import { REGION_CODE, catalog, compositionOf } from '../../../document-payload/lib/__fixtures__/two-garant-set';
import { buildGarantRow, createSet, upsertRow, type RowSet } from '../../../row-set';

/**
 * Общий набор из одной главной строки «Бухгалтер» с заданным договором и
 * количеством: договоры услуг (`internet`, `proxima`), абонемент, лицензия.
 * Сервисных строк в наборе нет, цена единицы равна цене главной строки.
 */
export const generalOf = (contractCode: string, quantity = 1): RowSet => {
    const row = buildGarantRow({
        catalog,
        regionCode: REGION_CODE,
        withTax: false,
        key: 'general_main',
        setId: 'general',
        role: 'main',
        complectCode: 'buh',
        supplyCode: 'internet_5',
        contractCode,
        composition: compositionOf('buh'),
        quantity,
    });
    if (!row) throw new Error(`нет строки для договора ${contractCode}`);
    return upsertRow(createSet('general', 'general'), row);
};
