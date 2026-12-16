'use client';

import { useCallback, useEffect, useState } from 'react';
import { PlansByDayHelper } from '../lib/api/plans-by-day-helper';
import { plansErrorText } from '../lib/plans-error.util';
import { PLANS_BY_DAY_ERRORS } from '../lib/plans-by-day.texts';
import type {
    PlanCalendar,
    PlanDaySaveRequest,
    PlanOverrideSaveRequest,
} from '../model/plans-by-day.types';
import {
    usePlansByDayRun,
    type PlansByDayEdit,
} from './use-plans-by-day-run';

const helper = new PlansByDayHelper();

/**
 * Календарь планов месяца: сотрудники × дни — отметки, правки и план дня
 * по показателям; сохранение дня и правки числа. Строки — как ответил
 * сервер: сотрудников не из своих отделов он молча отбрасывает. После
 * правки календарь перечитывается, готовые планы отчёта сбрасываются.
 */
export const usePlanCalendar = (
    month: string,
    userIds: readonly number[],
    codes: readonly string[],
) => {
    const { scope, busy, error, setError, run } = usePlansByDayRun();
    const [calendar, setCalendar] = useState<PlanCalendar | null>(null);
    const [loading, setLoading] = useState(true);
    const idsKey = userIds.join(',');
    const codesKey = codes.join(',');

    const load = useCallback(async () => {
        if (!idsKey) return;
        if (!scope) {
            setError(PLANS_BY_DAY_ERRORS.session);
            setLoading(false);
            return;
        }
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
    }, [scope, setError, month, idsKey, codesKey]);

    useEffect(() => {
        void load();
    }, [load]);

    const edit = useCallback(
        (action: PlansByDayEdit['action']) =>
            run({ action, fallback: PLANS_BY_DAY_ERRORS.save, reload: load }),
        [run, load],
    );

    const saveDay = useCallback(
        (day: PlanDaySaveRequest) =>
            edit(current => helper.saveDay(current, day)),
        [edit],
    );
    const saveOverride = useCallback(
        (override: PlanOverrideSaveRequest) =>
            edit(current => helper.saveOverride(current, override)),
        [edit],
    );
    const deleteOverride = useCallback(
        (target: { userId: number; day: string; code: string }) =>
            edit(current => helper.deleteOverride(current, target)),
        [edit],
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
