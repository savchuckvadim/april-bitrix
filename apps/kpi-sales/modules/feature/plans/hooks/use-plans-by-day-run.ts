'use client';

import { useCallback, useState } from 'react';
import { useAppDispatch } from '@/modules/app/lib/hooks/redux';
import {
    runPlansByDayEdit,
    type PlansByDayEdit,
} from '../model/plans-by-day-edit';
import { usePlansByDayScope } from './use-plans-by-day-scope';

export type { PlansByDayEdit } from '../model/plans-by-day-edit';

/**
 * Общее у экранов планов по дням (нормы, календарь): портал и пользователь
 * сессии, «занято», текст ошибки и правка — см. runPlansByDayEdit (прошла
 * — готовые планы сброшены, у правки норм выросла версия норм, экран
 * перечитан; не прошла — текст сервера).
 */
export const usePlansByDayRun = () => {
    const dispatch = useAppDispatch();
    const scope = usePlansByDayScope();
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const run = useCallback(
        (edit: PlansByDayEdit): Promise<boolean> =>
            runPlansByDayEdit(edit, { scope, dispatch, setBusy, setError }),
        [dispatch, scope],
    );

    return { scope, busy, error, setError, run };
};
