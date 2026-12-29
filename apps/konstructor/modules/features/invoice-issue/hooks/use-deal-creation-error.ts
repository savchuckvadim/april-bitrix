'use client';

import { useAppSelector } from '@/modules/app';
import { DEAL_CREATE_PENDING_TEXT } from '@/modules/features/deal-send';
import { lateDealCreationError } from '../lib/created-deal-error.util';

/**
 * Ошибка формы счёта. Сделку форма ждёт минуту, а создаваться она может дольше:
 * текст «создание ещё идёт» сменяется итогом, когда тот известен.
 */
export const useDealCreationError = (error: string | null): string | null => {
    const hasDeal = useAppSelector(state => state.app.dealId !== null);
    const failure = useAppSelector(state => (state.dealSend.status === 'error' ? state.dealSend.error : null));
    return lateDealCreationError({ error, pendingText: DEAL_CREATE_PENDING_TEXT, hasDeal, failure });
};
