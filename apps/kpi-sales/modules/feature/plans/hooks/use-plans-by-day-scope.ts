'use client';

import { useMemo } from 'react';
import { useAppSelector } from '@/modules/app/lib/hooks/redux';
import type { PlansByDayScope } from '../lib/api/plans-by-day-helper';
import { selectPlansRequesterUserId } from '../model/plans.selectors';

/**
 * Портал и кто спрашивает — для ручек планов по дням: Bitrix id реального
 * пользователя сессии (requesterUserId, не «Смотреть как…»). Нет портала
 * или пользователя — null: запрос не шлём, просим переоткрыть приложение.
 */
export const usePlansByDayScope = (): PlansByDayScope | null => {
    const domain = useAppSelector(state => state.app.domain);
    const requesterUserId = useAppSelector(selectPlansRequesterUserId);
    return useMemo(
        () => (domain && requesterUserId ? { domain, requesterUserId } : null),
        [domain, requesterUserId],
    );
};
