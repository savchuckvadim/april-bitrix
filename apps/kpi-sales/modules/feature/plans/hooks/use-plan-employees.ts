'use client';

import { useMemo } from 'react';
import { useAppSelector } from '@/modules/app/lib/hooks/redux';
import { PLANS_PERIOD_MAX_USERS } from '../lib/plans-by-day.consts';

export interface PlanEmployee {
    userId: number;
    name: string;
}

/** Сотрудники видимой структуры (Bitrix id и имя) — для норм и календаря. */
export const usePlanEmployees = (): PlanEmployee[] => {
    const items = useAppSelector(state => state.department.items);
    return useMemo(
        () =>
            (items ?? [])
                .filter(item => Number(item?.ID) > 0)
                .slice(0, PLANS_PERIOD_MAX_USERS)
                .map(item => ({
                    userId: Number(item.ID),
                    name:
                        [item.NAME, item.LAST_NAME].filter(Boolean).join(' ') ||
                        `Сотрудник #${item.ID}`,
                })),
        [items],
    );
};
