'use client';

import { useCallback, useMemo, useState } from 'react';
import { ONEC_PAYMENTS_TEXT as TEXT } from '../../consts/onec-payments.consts';
import type { OnecPayment, ResolveDraft } from '../../model';
import { formatRub } from '../format.util';
import {
    describeDraftBalance,
    describePaymentHead,
    toResolveLines,
} from '../onec-payment-view.util';
import {
    initialDraft,
    setDraftSum,
    summarizeDraft,
    toAllocations,
    toggleCandidate,
} from '../resolve-draft.util';
import { useResolveOnecPayment } from './use-onec-payments';

/**
 * Окно ручной привязки одной операции: черновик «счёт → сумма», итог и
 * отправка. Черновик живёт, пока окно открыто для этой операции (окно
 * монтируется с ключом operationId). Закрывается только по успешному ответу.
 */
export const useOnecResolveDialog = (portalId: number, payment: OnecPayment, onDone: () => void) => {
    const resolve = useResolveOnecPayment(portalId);
    const [draft, setDraft] = useState<ResolveDraft>(() => initialDraft(payment));

    const summary = useMemo(() => summarizeDraft(payment, draft), [payment, draft]);
    const lines = useMemo(
        () => toResolveLines(payment, draft, summary.invalidIds),
        [payment, draft, summary.invalidIds],
    );

    const toggle = useCallback(
        (invoiceId: string) => {
            const candidate = payment.candidates.find(item => item.id === invoiceId);
            if (candidate) setDraft(current => toggleCandidate(payment, current, candidate));
        },
        [payment],
    );
    const changeSum = useCallback((invoiceId: string, text: string) => {
        setDraft(current => setDraftSum(current, invoiceId, text));
    }, []);

    const submit = useCallback(() => {
        if (summary.problem) return;
        resolve.mutate(
            { operationId: payment.operationId, allocations: toAllocations(payment.candidates, draft) },
            { onSuccess: onDone },
        );
    }, [summary.problem, resolve, payment, draft, onDone]);

    return {
        head: describePaymentHead(payment),
        lines,
        distributed: TEXT.distributed(formatRub(summary.total), formatRub(payment.sum)),
        balance: describeDraftBalance(summary.left),
        problem: summary.problem,
        toggle,
        changeSum,
        submit,
        canSubmit: !summary.problem && !resolve.isPending,
        isSubmitting: resolve.isPending,
    };
};
