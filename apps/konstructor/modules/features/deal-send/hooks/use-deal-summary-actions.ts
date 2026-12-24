'use client';

import { useAppDispatch, useAppSelector } from '@/modules/app/lib/hooks/redux';
import { selectMainRow } from '@/modules/entities/row-set';
import { dealSummaryActions } from '../lib/deal-summary-actions.util';
import { saveDealIfChanged } from '../model/deal-send-thunk';

/**
 * Кнопки сделки в «Итоге» шага «Цены»: решение «сделка есть / нет» берётся там
 * же, где у кнопки сделки. Со сделкой «Далее» сразу ведёт на «Документ», а
 * изменившаяся сборка сохраняется в фоне тем же потоком, что кнопка «Сохранить сделку»:
 * документ клиенту важнее, даже если сохранение сломалось. Сбой висит
 * объявлением «Сделка не сохранена» на экранах документов с кнопкой
 * «Пересохранить»; повторные нажатия встают в очередь за идущей отправкой.
 */
export const useDealSummaryActions = () => {
    const dispatch = useAppDispatch();
    const hasDeal = useAppSelector(state => Boolean(state.app.dealId));
    const canSend = Boolean(useAppSelector(selectMainRow));
    const actions = dealSummaryActions({ hasDeal, canSend });

    return {
        ...actions,
        // сохранение уходит в фон и результата не ждёт: FlowSummary переходит сразу
        onNext: actions.nextSavesDeal
            ? () => {
                  dispatch(saveDealIfChanged());
                  return true;
              }
            : undefined,
    };
};
