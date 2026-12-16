'use client';

import { useCallback, useState } from 'react';
import { useAppDispatch } from '@/modules/app/lib/hooks/redux';
import type { PlansByDayScope } from '../lib/api/plans-by-day-helper';
import { plansErrorText } from '../lib/plans-error.util';
import { PLANS_BY_DAY_ERRORS } from '../lib/plans-by-day.texts';
import { plansActions } from '../model/plans-slice';
import { usePlansByDayScope } from './use-plans-by-day-scope';

/** Правка: запрос от имени пользователя сессии, текст ошибки и перечитка. */
export interface PlansByDayEdit {
    action: (scope: PlansByDayScope) => Promise<unknown>;
    /** Текст, если сервер не пояснил ошибку по-русски. */
    fallback: string;
    /** Перечитать экран после правки. */
    reload: () => Promise<void>;
}

/**
 * Общее у экранов планов по дням (нормы, календарь): портал и пользователь
 * сессии, «занято», текст ошибки. Правка прошла — готовые планы отчёта
 * сбрасываются (их посчитают заново) и экран перечитывается; не прошла —
 * текст сервера как есть (отказ по периметру), 401 — «Переоткройте
 * приложение из Битрикс24». Без пользователя сессии запрос не уходит.
 */
export const usePlansByDayRun = () => {
    const dispatch = useAppDispatch();
    const scope = usePlansByDayScope();
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const run = useCallback(
        async ({ action, fallback, reload }: PlansByDayEdit): Promise<boolean> => {
            if (!scope) {
                setError(PLANS_BY_DAY_ERRORS.session);
                return false;
            }
            setBusy(true);
            setError(null);
            try {
                await action(scope);
                dispatch(plansActions.readyPlansCleared());
                await reload();
                return true;
            } catch (reason) {
                setError(plansErrorText(reason, fallback));
                return false;
            } finally {
                setBusy(false);
            }
        },
        [dispatch, scope],
    );

    return { scope, busy, error, setError, run };
};
