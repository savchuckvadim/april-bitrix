'use client';

import { useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '@/modules/app/lib/hooks/redux';
import { fetchPresentationDeals } from '@/modules/entities/EventSale';
// Прямой путь: барель источника продажи тянет UI блока.
import { selectSaleSourceNeedsPreset } from '@/modules/features/SaleSource/lib/sale-source-selectors';

/**
 * Презентационные сделки для строки «Продажа» — подгружаются по факту выбора
 * статуса, а не на буте: список нужен единицам отчётов, а запрос к порталу
 * стоит денег и времени.
 *
 * Той же пачкой — записи проведённых презентаций клиента для предвыбора
 * источников продажи, если в каталоге есть источник с двумя ролями.
 */
export const usePresentationDeals = (enabled: boolean) => {
    const dispatch = useAppDispatch();
    const presDeals = useAppSelector(s => s.eventSale.presDeals);
    const withPresentationTags = useAppSelector(selectSaleSourceNeedsPreset);

    useEffect(() => {
        if (enabled) {
            dispatch(fetchPresentationDeals({ withPresentationTags }));
        }
    }, [enabled, withPresentationTags, dispatch]);

    return presDeals;
};
