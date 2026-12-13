'use client';

import { useCallback, useMemo, useState } from 'react';
import { getApiErrorMessage } from '@/modules/entities/pbx/lib/api-error';
import { ONEC_INVOICES_TEXT } from '../../consts/onec-invoices.consts';
import type { OnecInvoicesFilter } from '../../model';
import { hasInvoicesFilter, toDealView, toInvoicesQuery } from '../onec-invoice-view.util';
import { useOnecInvoiceDeals } from './use-onec-invoices';

/**
 * Состояние раздела «Счета 1С»: фильтры, страница и загрузка журнала.
 * Смена фильтра возвращает на первую страницу.
 */
export const useOnecInvoicesPanel = (portalId: number) => {
    const [filter, setFilter] = useState<OnecInvoicesFilter>({});
    const [page, setPage] = useState(1);

    const query = useMemo(() => toInvoicesQuery(portalId, filter, page), [portalId, filter, page]);
    const list = useOnecInvoiceDeals(query);
    const deals = useMemo(() => (list.data?.items ?? []).map(toDealView), [list.data]);

    const changeFilter = useCallback((next: OnecInvoicesFilter) => {
        setFilter(next);
        setPage(1);
    }, []);
    const resetFilter = useCallback(() => changeFilter({}), [changeFilter]);

    return {
        filter,
        changeFilter,
        resetFilter,
        canReset: hasInvoicesFilter(filter),
        setPage,
        deals,
        pager: list.data
            ? { page: list.data.page, pageSize: list.data.pageSize, total: list.data.total }
            : null,
        isLoading: list.isLoading,
        isFetching: list.isFetching,
        isEmpty: list.isSuccess && deals.length === 0,
        loadError: list.isError
            ? getApiErrorMessage(list.error, ONEC_INVOICES_TEXT.loadError)
            : null,
    };
};
