'use client';

import { useAppSelector } from '@/modules/app/lib/hooks/redux';

const CREATION_SLOW_TEXT = 'Битрикс отвечает медленно. Сделка создаётся, можно продолжать работу';

/**
 * Состояние отправки сделки словами: долгое создание, ошибка и незаписанные
 * поля с адресом правки. Общее для всех кнопок сделки.
 */
export const useDealSendStatus = () => {
    const status = useAppSelector(state => state.dealSend.status);
    const error = useAppSelector(state => state.dealSend.error);
    const warnings = useAppSelector(state => state.dealSend.warnings);
    const isCreationSlow = useAppSelector(state => state.dealSend.isCreationSlow);

    return {
        notice: status === 'sending' && isCreationSlow ? CREATION_SLOW_TEXT : null,
        error: status === 'error' ? error : null,
        warnings,
    };
};
