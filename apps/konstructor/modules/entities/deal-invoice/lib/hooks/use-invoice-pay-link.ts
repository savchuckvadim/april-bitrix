'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import type { DealInvoice, DealInvoicePayLink } from '../../model';
import { DealInvoiceHelper } from '../api/deal-invoice-helper';
import { createPayLinkController } from '../invoice-pay-link-controller';
import {
    clearPayLinkState,
    payLinkStateOf,
    setPayLinkState,
    submittingPayLinkIds,
    type PayLinkInvoiceState,
    type PayLinkStates,
} from '../invoice-pay-link-state.util';
import { payLinkFromResult } from '../invoice-pay-link.util';

const helper = new DealInvoiceHelper();

export interface InvoicePayLinkParams {
    domain: string;
    dealId: number;
    /** Бэк выдал ссылку: она встаёт в строку счёта по id (остальные поля строки не трогаются). */
    onLinked: (invoiceId: string, link: DealInvoicePayLink) => void;
    reload: () => Promise<void>;
}

/**
 * Выдача ссылки на оплату. Состояние запроса ведётся по id счёта, поэтому
 * ответ по закрытому окну или по другому счёту не попадает в открытое окно:
 * он только ложится ссылкой в строку списка. Ошибка остаётся у окна и не
 * влияет на остальную вкладку.
 */
export const useInvoicePayLink = (params: InvoicePayLinkParams) => {
    const [states, setStates] = useState<PayLinkStates>({});
    const paramsRef = useRef(params);
    useEffect(() => {
        paramsRef.current = params;
    });
    // второй клик до ответа отсекается синхронно, не дожидаясь перерисовки
    const activeRef = useRef(new Set<string>());

    const controller = useMemo(
        () =>
            createPayLinkController({
                api: helper,
                getScope: () => ({ domain: paramsRef.current.domain, dealId: paramsRef.current.dealId }),
                onCreated: (invoiceId, result) =>
                    paramsRef.current.onLinked(invoiceId, payLinkFromResult(result)),
                reload: () => paramsRef.current.reload(),
            }),
        [],
    );

    const patch = (id: string, next: PayLinkInvoiceState) =>
        setStates(current => setPayLinkState(current, id, next));

    const create = async (invoice: Pick<DealInvoice, 'id'>, email: string): Promise<void> => {
        const id = invoice.id;
        if (activeRef.current.has(id)) return;
        activeRef.current.add(id);
        patch(id, { submitting: true, error: null, warnings: [] });
        try {
            const outcome = await controller.create(invoice, email);
            if (outcome.type === 'created') {
                patch(id, { submitting: false, error: null, warnings: outcome.result.warnings ?? [] });
            } else if (outcome.type === 'failed') {
                patch(id, { submitting: false, error: outcome.error, warnings: [] });
            }
        } finally {
            activeRef.current.delete(id);
        }
    };

    /** Окно открыто заново: прежние ошибка и предупреждения счёта не нужны. */
    const reset = (id: string) => setStates(current => clearPayLinkState(current, id));

    const stateOf = (id: string | null) => payLinkStateOf(states, id);
    const submittingIds = useMemo(() => submittingPayLinkIds(states), [states]);

    return { stateOf, submittingIds, create, reset };
};
