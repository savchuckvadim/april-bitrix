'use client';

import { useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '@/modules/app/lib/hooks/redux';
import { fetchCrmContacts } from '../model/CrmContactThunk';
import {
    selectCrmContactScope,
    selectCrmContacts,
    selectCrmContactsFill,
    selectCrmContactsLoadState,
    selectCrmTraitFields,
} from '../model/selectors';

/**
 * Контакты сделки и компании для экрана: на входе грузятся (один раз на пару
 * сделка и компания), когда готов слепок портала с признаками.
 */
export const useCrmContacts = () => {
    const dispatch = useAppDispatch();
    const portalReady = useAppSelector(state => Boolean(state.portal.current));
    const { dealId, companyId } = useAppSelector(selectCrmContactScope);
    const state = useAppSelector(store => store.crmContact);
    const contacts = useAppSelector(selectCrmContacts);
    const traitFields = useAppSelector(selectCrmTraitFields);
    const fill = useAppSelector(selectCrmContactsFill);
    const loadState = useAppSelector(selectCrmContactsLoadState);

    useEffect(() => {
        if (portalReady) void dispatch(fetchCrmContacts());
    }, [portalReady, dealId, companyId, dispatch]);

    return {
        contacts,
        traitFields,
        fill,
        hidden: state.hidden,
        error: state.error,
        // пока слепок портала не пришёл, загрузка ещё не началась
        loadState,
        isLoading: loadState === 'loading',
        isFailed: loadState === 'failed',
        hasScope: dealId !== null || companyId !== null,
        reload: () => void dispatch(fetchCrmContacts({ force: true })),
    };
};
