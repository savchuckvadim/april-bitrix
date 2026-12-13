'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import type { OnecInvoiceDealPage, OnecInvoicesQuery } from '../../model';
import { OnecInvoicesHelper } from '../api/onec-invoices-helper';

const helper = new OnecInvoicesHelper();

export const ONEC_INVOICES_KEY = ['konstructor-onec-invoices'] as const;

/** Страница журнала по сделкам; прошлая страница держится, пока грузится следующая. */
export const useOnecInvoiceDeals = (query: OnecInvoicesQuery) =>
    useQuery<OnecInvoiceDealPage, Error>({
        queryKey: [...ONEC_INVOICES_KEY, 'deals', query],
        queryFn: () => helper.listByDeal(query),
        enabled: query.portalId > 0,
        placeholderData: keepPreviousData,
    });
