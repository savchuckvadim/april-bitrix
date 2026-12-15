'use client';

import { useCallback, useEffect, useState } from 'react';
import { useAppDispatch } from '@/modules/app/lib/hooks/redux';
import { PlansByDayHelper } from '../lib/api/plans-by-day-helper';
import { plansErrorText } from '../lib/plans-error.util';
import { PLANS_BY_DAY_ERRORS } from '../lib/plans-by-day.texts';
import { plansActions } from '../model/plans-slice';
import type {
    PlanCalendar,
    PlanDaySaveRequest,
    PlanOverrideSaveRequest,
} from '../model/plans-by-day.types';
import { usePlansByDayScope } from './use-plans-by-day-scope';

const helper = new PlansByDayHelper();

/**
 * Календарь планов месяца: сотрудники × дни — отметки, правки и план дня
 * по показателям; сохранение дня и правки числа. После правки календарь
 * перечитывается, готовые планы отчёта сбрасываются.
 */
export const usePlanCalendar = (
    month: string,
    userIds: readonly number[],
    codes: readonly string[],
) => {
    const dispatch = useAppDispatch();
    const scope = usePlansByDayScope();
    const [calendar, setCalendar] = useState<PlanCalendar | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);
    const idsKey = userIds.join(',');
    const codesKey = codes.join(',');

    const load = useCallback(async () => {
        if (!scope.domain || !idsKey) return;
        setLoading(true);
        try {
            setCalendar(
                await helper.calendar(
                    scope,
                    month,
                    idsKey.split(',').map(Number),
                    codesKey ? codesKey.split(',') : [],
                ),
            );
            setError(null);
        } catch (reason) {
            setError(plansErrorText(reason, PLANS_BY_DAY_ERRORS.load));
        } finally {
            setLoading(false);
        }
    }, [scope, month, idsKey, codesKey]);

    useEffect(() => {
        void load();
    }, [load]);

    const run = useCallback(
        async (action: () => Promise<unknown>) => {
            setBusy(true);
            setError(null);
            try {
                await action();
                dispatch(plansActions.readyPlansCleared());
                await load();
                return true;
            } catch (reason) {
                setError(plansErrorText(reason, PLANS_BY_DAY_ERRORS.save));
                return false;
            } finally {
                setBusy(false);
            }
        },
        [dispatch, load],
    );

    const saveDay = useCallback(
        (day: PlanDaySaveRequest) => run(() => helper.saveDay(scope, day)),
        [run, scope],
    );
    const saveOverride = useCallback(
        (override: PlanOverrideSaveRequest) =>
            run(() => helper.saveOverride(scope, override)),
        [run, scope],
    );
    const deleteOverride = useCallback(
        (target: { userId: number; day: string; code: string }) =>
            run(() => helper.deleteOverride(scope, target)),
        [run, scope],
    );

    return {
        calendar,
        loading,
        error,
        busy,
        saveDay,
        saveOverride,
        deleteOverride,
    };
};
