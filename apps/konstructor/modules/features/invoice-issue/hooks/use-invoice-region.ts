'use client';

import { useAppDispatch, useAppSelector } from '@/modules/app';
import { selectableRegions, selectCatalog } from '@/modules/entities/catalog';
import { rowSetActions } from '@/modules/entities/row-set';

/** Регион клиента для счёта: цены и региональный инфоблок считаются по нему. */
export const useInvoiceRegion = () => {
    const dispatch = useAppDispatch();
    const regions = useAppSelector(selectCatalog).regions.items;
    const regionCode = useAppSelector(state => state.rowSet.context.regionCode);

    return {
        regionCode,
        regions: selectableRegions(regions, { showAll: false, currentCode: regionCode }),
        setRegion: (code: string) => dispatch(rowSetActions.setContext({ regionCode: code })),
    };
};
