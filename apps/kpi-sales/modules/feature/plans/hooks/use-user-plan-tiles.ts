'use client';

import { useMemo } from 'react';
import { useAppSelector } from '@/modules/app/lib/hooks/redux';
import { selectIsPublic } from '@/modules/app';
import { userPlanTiles, type UserPlanTile } from '../lib/user-plan-tiles.util';
import { usePlanAchievement } from './use-plan-achievement';
import { usePlansData } from './use-plans-data';

export interface UseUserPlanTilesResult {
    /** Плитки по правилу режима; пусто — секцию «Планов» не рисуем. */
    tiles: UserPlanTile[];
    /** Ожидаемая доля выполнения к «сейчас» (риска прогресс-баров). */
    expected: number;
}

/**
 * Плитки «Планов» страницы сотрудника. Публичная ссылка, нет доступа или
 * планы не настроены — плиток нет; иначе — userPlanTiles: при планах по
 * дням план больше нуля, без них — заданный план, как на проде.
 */
export const useUserPlanTiles = (userId: number): UseUserPlanTilesResult => {
    const isPublic = useAppSelector(selectIsPublic);
    const byDay = useAppSelector(state => state.plans.byDay);
    const plans = usePlansData();
    const userIds = useMemo(() => [userId], [userId]);
    const achievement = usePlanAchievement(plans.indicators, userIds);
    const visible = !isPublic && plans.canView && plans.isConfigured;
    const tiles = useMemo(
        () =>
            visible
                ? userPlanTiles(plans.indicators, achievement.rows[0], byDay)
                : [],
        [visible, plans.indicators, achievement.rows, byDay],
    );

    return { tiles, expected: achievement.expected };
};
