'use client';

import { useEffect, useRef } from 'react';
import { useAppDispatch, useAppSelector } from '@/modules/app/lib/hooks/redux';
// прямым путём: баррель журнала тянет его хуки и UI-утилиты
import type { DealInvoice } from '../../../deal-invoice/model';
import {
    adoptJournalInvoiceOwner,
    resolveInvoiceOwnerByJournal,
    selectJournalInvoiceNumber,
} from '../../model/JournalOwnerThunk';
import { journalAskStep, type LoadedJournalState } from '../journal-ask.util';

/** Журнал сделки, который экран уже читает сам (useDealInvoices): второго запроса не нужно. */
export type LoadedInvoiceJournal = LoadedJournalState<DealInvoice>;

export interface UseJournalInvoiceOwnerOptions {
    /** false — экрану владелец номера не нужен (КП без главной строки) */
    enabled?: boolean;
    /** Журнал, прочитанный экраном (форма счёта) */
    loaded?: LoadedInvoiceJournal;
}

/**
 * Экраны КП и счёта: номер счёта в сделке есть → чей он, спрашиваем у журнала
 * счетов, один раз за вход на экран по сделке. Журнал главнее пары из слепка,
 * браузера и догадки. Пока слепок, поставщики или настройки не пришли, хук
 * ждёт. С журналом экрана берутся его счета, когда пришли счета именно этой
 * сделки; не загрузился — поведение прежнее.
 */
export const useJournalInvoiceOwner = ({ enabled = true, loaded }: UseJournalInvoiceOwnerOptions = {}): void => {
    const dispatch = useAppDispatch();
    const number = useAppSelector(selectJournalInvoiceNumber);
    const domain = useAppSelector(state => state.app.domain);
    const dealId = useAppSelector(state => state.app.dealId);
    const askedRef = useRef<string | null>(null);
    const hasLoaded = loaded !== undefined;
    const loadedStatus = loaded?.status ?? 'loading';
    const loadedItems = loaded?.items;
    const loadedDomain = loaded?.scope?.domain ?? null;
    const loadedDealId = loaded?.scope?.dealId ?? null;

    useEffect(() => {
        const scope = loadedDomain && loadedDealId ? { domain: loadedDomain, dealId: loadedDealId } : null;
        const step = journalAskStep({
            enabled,
            number,
            domain,
            dealId,
            askedKey: askedRef.current,
            loaded: hasLoaded ? { status: loadedStatus, items: loadedItems ?? [], scope } : undefined,
        });
        if (!step || !domain || !dealId) return;
        askedRef.current = step.key;
        if (!step.items) {
            void dispatch(resolveInvoiceOwnerByJournal());
            return;
        }
        // журнал внешний для основного потока: сбой разбора экрану не мешает
        try {
            dispatch(adoptJournalInvoiceOwner(step.items, { domain, dealId }));
        } catch (error) {
            console.warn('snapshot: журнал счетов экрана не применён, поставщик номера счёта прежний', error);
        }
    }, [enabled, number, domain, dealId, hasLoaded, loadedStatus, loadedItems, loadedDomain, loadedDealId, dispatch]);
};
