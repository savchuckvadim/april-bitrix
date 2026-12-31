'use client';

import { useMemo } from 'react';
import { useAppSelector } from '@/modules/app/lib/hooks/redux';
import { selectSupplyReportFieldsConfig } from '@/modules/entities/app-settings';
import { selectPeriodStore } from '@/modules/entities/service-offer';
import {
    configuredSupplyItems,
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
 * Форма отчёта о поставке: видимые поля по области, без скрытых порталом,
 * собранные в блоки. Группа «Создавался ли Договор / Счет» — блок с зависимыми
 * полями, которые открываются ответом «Да». Пометка в шапке говорит, где
 * сохраняются видимые поля: в сделке или в сборке сделки.
 */
export const useSupplyForm = () => {
    const status = useAppSelector(selectSupplyFormStatus);
    const error = useAppSelector(state => state.supplyReport.formError);
    const saveError = useAppSelector(selectSupplySaveError);
    const items = useAppSelector(selectSupplyItems);
    const scope = useAppSelector(supplyFormScope);
    const dealFields = useAppSelector(supplyDealFieldsOf);
    const store = useAppSelector(selectPeriodStore);
    const fieldsConfig = useAppSelector(selectSupplyReportFieldsConfig);

    const visible = useMemo(
        () => (scope ? configuredSupplyItems(visibleSupplyItems(items, scope), fieldsConfig) : []),
        [items, scope, fieldsConfig],
    );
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
        /** Портал скрыл все поля формы: карточки на экране нет */
        isEmpty: status === 'ready' && blocks.length === 0,
        error: status === 'error' ? error : saveError,
        saveNote,
        blocks,
    };
};
