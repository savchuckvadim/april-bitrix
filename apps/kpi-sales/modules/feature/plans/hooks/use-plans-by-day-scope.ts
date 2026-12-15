'use client';

import { useMemo } from 'react';
import { useAppSelector } from '@/modules/app/lib/hooks/redux';
import type { PlansByDayScope } from '../lib/api/plans-by-day-helper';

/**
 * Портал и кто спрашивает — для ручек планов по дням: Bitrix id реального
 * пользователя сессии (requesterUserId, не «Смотреть как…»).
 */
export const usePlansByDayScope = (): PlansByDayScope => {
    const domain = useAppSelector(state => state.app.domain);
    const requesterUserId = useAppSelector(state =>
        Number(state.app.bitrix.user?.ID ?? 0),
    );
    return useMemo(
        () => ({ domain, requesterUserId }),
        [domain, requesterUserId],
    );
};
