'use client';

import { useMemo } from 'react';
import { useAppSelector } from '@/modules/app/lib/hooks/redux';
import {
    groupSupplyItems,
    selectSupplyFormStatus,
    selectSupplyItems,
    supplyFormScope,
    visibleSupplyItems,
} from '@/modules/entities/supply-report-document';

/**
 * Форма отчёта о поставке: видимые поля по области, собранные в блоки. Группа
 * «Создавался ли Договор / Счет» — блок с зависимыми полями, которые открываются
 * ответом «Да».
 */
export const useSupplyForm = () => {
    const status = useAppSelector(selectSupplyFormStatus);
    const error = useAppSelector(state => state.supplyReport.formError);
    const items = useAppSelector(selectSupplyItems);
    const scope = useAppSelector(supplyFormScope);

    const blocks = useMemo(
        () => groupSupplyItems(scope ? visibleSupplyItems(items, scope) : []),
        [items, scope],
    );

    return {
        isLoading: status === 'loading' || status === 'idle',
        error: status === 'error' ? error : null,
        blocks,
    };
};
