'use client';

import { useMemo } from 'react';
import { useAppSelector } from '@/modules/app/lib/hooks/redux';
import { selectCatalog, selectCatalogReady } from '@/modules/entities/catalog';
import { selectVariantRecords } from '@/modules/entities/complect-variant';
import { selectAlternativeSets, selectGeneralSet } from '@/modules/entities/row-set';
import { createCurrentSetResolver, type CurrentSetResolver } from '../current-invoice-set.util';

/**
 * Поиск нынешнего набора счёта: метка актуальности во вкладке «Счета» и сверка
 * прежних счетов варианта в форме счёта. Резолвер пересоздаётся только при смене
 * живой сборки, записей вариантов или каталога; сами наборы считаются в нём по
 * требованию, поэтому рендер без счетов ничего не разбирает. Есть ли на портале
 * смарт вариантов, решает вызывающий: у вкладки и у формы свои селекторы.
 */
export const useCurrentSetResolver = (hasVariantSmart: boolean): CurrentSetResolver => {
    const catalog = useAppSelector(selectCatalog);
    const isCatalogReady = useAppSelector(selectCatalogReady);
    const general = useAppSelector(selectGeneralSet);
    const alternative = useAppSelector(selectAlternativeSets);
    const regionCode = useAppSelector(state => state.rowSet.context.regionCode);
    const records = useAppSelector(selectVariantRecords);
    const openVariantSmartId = useAppSelector(state => state.complectVariant.openVariantSmartId);

    return useMemo(
        () =>
            createCurrentSetResolver({
                catalog: isCatalogReady ? catalog : null,
                live: { regionCode, general, alternative },
                openVariantSmartId,
                records,
                hasVariantSmart,
            }),
        [catalog, isCatalogReady, general, alternative, regionCode, records, openVariantSmartId, hasVariantSmart],
    );
};
