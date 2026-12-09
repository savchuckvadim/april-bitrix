'use client';

import { useMemo } from 'react';
import { useAppSelector } from '@/modules/app/lib/hooks/redux';
import {
    useCurrentRelations,
    type RelatedDeal,
} from '@/modules/entities/RelatedCrm';
import { findOpenCompanyWork } from '../company-work';

/**
 * Открытая «ОП Основная» клиента из того, что уже в сторе: граф связей
 * (если «История» открывалась) и сделки привязок задач. Лишних запросов
 * нет; не нашлась — кнопка остаётся «Преобразовать в работу», а бэк всё
 * равно присоединит лид, если сделка есть.
 */
export const useOpenCompanyWork = (): RelatedDeal | null => {
    const { details } = useCurrentRelations();
    const boundById = useAppSelector(s => s.taskDeals.byId);
    return useMemo(
        () =>
            findOpenCompanyWork([
                ...(details?.deals ?? []),
                ...Object.values(boundById),
            ]),
        [details?.deals, boundById],
    );
};
