'use client';

import { useMemo } from 'react';
import { useAppSelector } from '@/modules/app/lib/hooks/redux';
import { selectCatalog, selectCatalogReady } from '@/modules/entities/catalog';
import { selectAlternativeSets, selectGeneralSet } from '@/modules/entities/row-set';
import {
    createCurrentSetResolver,
    type CurrentSetResolver,
} from '../lib/current-invoice-set.util';
import { selectHasVariantSmart } from '../lib/has-variant-smart.selector';

/**
 * Поиск нынешнего набора счёта (для метки актуальности). Резолвер пересоздаётся
 * только при смене живой сборки, записей вариантов или каталога; сами наборы
 * считаются в нём по требованию, поэтому рендер без счетов ничего не разбирает.
 */
export const useCurrentSetResolver = (): CurrentSetResolver => {
    const catalog = useAppSelector(selectCatalog);
    const isCatalogReady = useAppSelector(selectCatalogReady);
    const general = useAppSelector(selectGeneralSet);
    const alternative = useAppSelector(selectAlternativeSets);
    const regionCode = useAppSelector(state => state.rowSet.context.regionCode);
    const records = useAppSelector(state => state.complectVariant.records);
    const openVariantSmartId = useAppSelector(state => state.complectVariant.openVariantSmartId);
    const hasVariantSmart = useAppSelector(selectHasVariantSmart);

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
