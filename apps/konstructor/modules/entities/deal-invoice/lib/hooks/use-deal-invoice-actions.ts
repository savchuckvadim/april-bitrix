'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import type { DealInvoice } from '../../model';
import { DealInvoiceHelper } from '../api/deal-invoice-helper';
import {
    createInvoiceActionController,
    type InvoiceActionDeps,
} from '../invoice-action-controller';

const helper = new DealInvoiceHelper();

export interface DealInvoiceActionsParams {
    domain: string;
    dealId: number;
    /** Кто делает действие: id сотрудника Битрикса, бэк сверяет его с сессией. */
    requesterUserId: string;
    /** Нынешний список: по нему видно, остались ли у номера другие версии. */
    items: readonly DealInvoice[];
    /** Бэк вернул обновлённый счёт (аннулирован, возвращён в работу). */
    onUpdated: (invoice: DealInvoice) => void;
    /** Счёт удалён. */
    onRemoved: (id: string) => void;
    /** Перечитать список. */
    reload: () => Promise<void>;
}

/**
 * Действия над счетом сделки. Результат показывается по факту ответа:
 * успех и текст отказа сервера уходят тостом. Логика (занятость по id,
 * перечитывание списка после удаления версии и после 404/409) в
 * `createInvoiceActionController`; здесь только связка с React.
 */
export const useDealInvoiceActions = (params: DealInvoiceActionsParams) => {
    const [busyIds, setBusyIds] = useState<ReadonlySet<string>>(() => new Set());
    // контроллер один на вкладку, а читает он всегда свежие параметры
    const paramsRef = useRef(params);
    useEffect(() => {
        paramsRef.current = params;
    });

    const controller = useMemo(() => {
        const deps: InvoiceActionDeps = {
            api: helper,
            getRequest: () => {
                const { domain, dealId, requesterUserId } = paramsRef.current;
                return { domain, dealId, requesterUserId };
            },
            getItems: () => paramsRef.current.items,
            onUpdated: invoice => paramsRef.current.onUpdated(invoice),
            onRemoved: id => paramsRef.current.onRemoved(id),
            reload: () => paramsRef.current.reload(),
            notify: {
                success: text => {
                    toast.success(text);
                },
                warning: text => {
                    toast.warning(text, { duration: 10000 });
                },
                error: (title, description) => {
                    toast.error(title, { description });
                },
            },
            onBusyChange: setBusyIds,
        };
        return createInvoiceActionController(deps);
    }, []);

    return { busyIds, run: controller.run };
};
