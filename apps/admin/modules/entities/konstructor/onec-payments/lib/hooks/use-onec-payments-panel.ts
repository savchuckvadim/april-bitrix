'use client';

import { useCallback, useMemo, useState } from 'react';
import { getApiErrorMessage } from '@/modules/entities/pbx/lib/api-error';
import { ONEC_PAYMENTS_TEXT } from '../../consts/onec-payments.consts';
import type { OnecPayment, OnecPaymentsFilter } from '../../model';
import {
    describeRelease,
    hasPaymentsFilter,
    toPaymentRowView,
    toPaymentsQuery,
} from '../onec-payment-view.util';
import { useOnecPayments, useReleaseOnecPayment } from './use-onec-payments';

/**
 * Состояние раздела «Оплаты из 1С»: фильтры, страница, список, окно ручной
 * привязки и подтверждение отвязки. Смена фильтра возвращает на первую
 * страницу. Окна держат id операции, сама операция берётся из текущего списка.
 */
export const useOnecPaymentsPanel = (portalId: number) => {
    const [filter, setFilter] = useState<OnecPaymentsFilter>({});
    const [page, setPage] = useState(1);
    const [resolveId, setResolveId] = useState<string | null>(null);
    const [releaseId, setReleaseId] = useState<string | null>(null);

    const query = useMemo(() => toPaymentsQuery(portalId, filter, page), [portalId, filter, page]);
    const list = useOnecPayments(query);
    const release = useReleaseOnecPayment(portalId);

    const payments = useMemo(() => list.data?.items ?? [], [list.data]);
    const rows = useMemo(() => payments.map(toPaymentRowView), [payments]);
    const findPayment = useCallback(
        (id: string | null): OnecPayment | null =>
            (id && payments.find(payment => payment.operationId === id)) || null,
        [payments],
    );
    const resolveTarget = findPayment(resolveId);
    const releaseTarget = findPayment(releaseId);

    const changeFilter = useCallback((next: OnecPaymentsFilter) => {
        setFilter(next);
        setPage(1);
    }, []);
    const resetFilter = useCallback(() => changeFilter({}), [changeFilter]);

    const closeResolve = useCallback(() => setResolveId(null), []);
    const closeRelease = useCallback((open: boolean) => {
        if (!open) setReleaseId(null);
    }, []);
    const confirmRelease = useCallback(() => {
        if (releaseId) release.mutate(releaseId);
    }, [release, releaseId]);

    return {
        filter,
        changeFilter,
        resetFilter,
        canReset: hasPaymentsFilter(filter),
        setPage,
        rows,
        pager: list.data
            ? { page: list.data.page, pageSize: list.data.pageSize, total: list.data.total }
            : null,
        isLoading: list.isLoading,
        isFetching: list.isFetching,
        isEmpty: list.isSuccess && rows.length === 0,
        loadError: list.isError
            ? getApiErrorMessage(list.error, ONEC_PAYMENTS_TEXT.loadError)
            : null,

        resolveTarget,
        openResolve: setResolveId,
        closeResolve,

        releaseTarget,
        releaseText: releaseTarget ? describeRelease(releaseTarget) : '',
        askRelease: setReleaseId,
        closeRelease,
        confirmRelease,
        releasingId: release.isPending ? release.variables ?? null : null,
    };
};
