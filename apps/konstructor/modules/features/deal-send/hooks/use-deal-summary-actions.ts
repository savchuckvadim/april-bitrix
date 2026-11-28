'use client';

import { useAppSelector } from '@/modules/app/lib/hooks/redux';
import { selectMainRow } from '@/modules/entities/row-set';
import { dealNextBusyLabel, dealSummaryActions } from '../lib/deal-summary-actions.util';
import { useDealSend } from './use-deal-send';

/**
 * Кнопки сделки в «Итоге» шага «Цены»: решение «сделка есть / нет» берётся там
 * же, где у кнопки сделки. Со сделкой «Далее» сохраняет её тем же потоком, что
 * кнопка «Сохранить сделку» (`useDealSend`), и идёт дальше только после
 * успешного сохранения: не удалось, остаёмся на «Ценах», ошибка и попап «не
 * записано» стоят в итоге. Пока идёт сохранение, «Далее» в загрузке.
 */
export const useDealSummaryActions = () => {
    const hasDeal = useAppSelector(state => Boolean(state.app.dealId));
    const canSend = Boolean(useAppSelector(selectMainRow));
    const deal = useDealSend();
    const actions = dealSummaryActions({ hasDeal, canSend });

    return {
        ...actions,
        // переход после сохранения делает FlowSummary по результату: ok — дальше, нет — остаёмся
        onNext: actions.nextSavesDeal ? deal.send : undefined,
        nextBusyLabel: dealNextBusyLabel({
            nextSavesDeal: actions.nextSavesDeal,
            isSending: deal.isSending,
            label: deal.label,
        }),
    };
};
