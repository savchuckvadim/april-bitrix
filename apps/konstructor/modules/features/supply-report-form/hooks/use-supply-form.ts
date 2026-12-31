'use client';

import { useMemo } from 'react';
import { useAppSelector } from '@/modules/app/lib/hooks/redux';
import { selectPeriodStore } from '@/modules/entities/service-offer';
import {
    groupSupplyItems,
    selectSupplyFormStatus,
    selectSupplyItems,
    selectSupplySaveError,
    splitSupplyStores,
    supplyDealFieldsOf,
    supplyFormScope,
    visibleSupplyItems,
} from '@/modules/entities/supply-report-document';
import { supplyFormSaveNote } from '../lib/supply-form-save-note';

/**
 * Форма отчёта о поставке: видимые поля по области, собранные в блоки. Группа
 * «Создавался ли Договор / Счет» — блок с зависимыми полями, которые открываются
 * ответом «Да». Пометка в шапке говорит, где сохраняются видимые поля: в
 * сделке или в сборке сделки.
 */
export const useSupplyForm = () => {
    const status = useAppSelector(selectSupplyFormStatus);
    const error = useAppSelector(state => state.supplyReport.formError);
    const saveError = useAppSelector(selectSupplySaveError);
    const items = useAppSelector(selectSupplyItems);
    const scope = useAppSelector(supplyFormScope);
    const dealFields = useAppSelector(supplyDealFieldsOf);
    const store = useAppSelector(selectPeriodStore);

    const visible = useMemo(() => (scope ? visibleSupplyItems(items, scope) : []), [items, scope]);
    const blocks = useMemo(() => groupSupplyItems(visible), [visible]);
    const saveNote = useMemo(() => {
        const stores = splitSupplyStores(visible, dealFields);
        return supplyFormSaveNote({
            store,
            dealItems: stores.deal,
            draftItems: stores.draft,
            sessionItems: stores.none,
        });
    }, [visible, dealFields, store]);

    return {
        isLoading: status === 'loading' || status === 'idle',
        error: status === 'error' ? error : saveError,
        saveNote,
        blocks,
    };
};
