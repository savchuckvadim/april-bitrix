'use client';

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { getApiErrorMessage } from '@/modules/entities/pbx/lib/api-error';
import { ONEC_PAYMENTS_TEXT as TEXT } from '../../consts/onec-payments.consts';
import type {
    OnecAllocationInput,
    OnecPayment,
    OnecPaymentPage,
    OnecPaymentsQuery,
} from '../../model';
import { OnecPaymentsHelper } from '../api/onec-payments-helper';
import { describeAllocations } from '../onec-payment-view.util';

const helper = new OnecPaymentsHelper();

export const ONEC_PAYMENTS_KEY = ['konstructor-onec-payments'] as const;

/** Страница оплат портала; прошлая страница держится, пока грузится следующая. */
export const useOnecPayments = (query: OnecPaymentsQuery) =>
    useQuery<OnecPaymentPage, Error>({
        queryKey: [...ONEC_PAYMENTS_KEY, 'list', query],
        queryFn: () => helper.list(query),
        enabled: query.portalId > 0,
        placeholderData: keepPreviousData,
    });

export interface ResolveOnecPaymentVars {
    operationId: string;
    allocations: OnecAllocationInput[];
}

/** Привязать оплату вручную; тост — по ответу бэка, с тем, куда легли доли. */
export const useResolveOnecPayment = (portalId: number) => {
    const qc = useQueryClient();
    return useMutation<OnecPayment, Error, ResolveOnecPaymentVars>({
        mutationFn: ({ operationId, allocations }) =>
            helper.resolve(portalId, operationId, allocations),
        onSuccess: payment => {
            toast.success(TEXT.resolved, { description: describeAllocations(payment.allocations) });
            return qc.invalidateQueries({ queryKey: ONEC_PAYMENTS_KEY });
        },
        onError: error =>
            toast.error(TEXT.resolveError, { description: getApiErrorMessage(error) }),
    });
};

/** Отвязать оплату: доли сняты, операция снова спорная. */
export const useReleaseOnecPayment = (portalId: number) => {
    const qc = useQueryClient();
    return useMutation<OnecPayment, Error, string>({
        mutationFn: operationId => helper.release(portalId, operationId),
        onSuccess: () => {
            toast.success(TEXT.released);
            return qc.invalidateQueries({ queryKey: ONEC_PAYMENTS_KEY });
        },
        onError: error =>
            toast.error(TEXT.releaseError, { description: getApiErrorMessage(error) }),
    });
};
