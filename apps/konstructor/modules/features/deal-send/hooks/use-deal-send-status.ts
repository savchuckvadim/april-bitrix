'use client';

import { useAppSelector } from '@/modules/app/lib/hooks/redux';

/** Итог последней отправки сделки: ошибка и незаписанные поля с адресом правки. Общий для всех кнопок сделки. */
export const useDealSendStatus = () => {
    const status = useAppSelector(state => state.dealSend.status);
    const error = useAppSelector(state => state.dealSend.error);
    const warnings = useAppSelector(state => state.dealSend.warnings);

    return { error: status === 'error' ? error : null, warnings };
};
