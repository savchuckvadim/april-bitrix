'use client';

import { useCallback, useEffect, useState } from 'react';
import { useAppDispatch } from '@/modules/app/lib/hooks/redux';
import { PlansByDayHelper } from '../lib/api/plans-by-day-helper';
import { plansErrorText } from '../lib/plans-error.util';
import { PLANS_BY_DAY_ERRORS } from '../lib/plans-by-day.texts';
import { plansActions } from '../model/plans-slice';
import type {
    PlanNormAddRequest,
    PlanNormsList,
} from '../model/plans-by-day.types';
import { usePlansByDayScope } from './use-plans-by-day-scope';

const helper = new PlansByDayHelper();

export type PlanNormsStatus = 'loading' | 'ready' | 'error';

/**
 * Нормы планов портала с историей: список, добавление версии с даты и
 * удаление будущей. После правки список перечитывается, а готовые планы
 * отчёта сбрасываются (их посчитают заново).
 */
export const usePlanNorms = () => {
    const dispatch = useAppDispatch();
    const scope = usePlansByDayScope();
    const [list, setList] = useState<PlanNormsList | null>(null);
    const [status, setStatus] = useState<PlanNormsStatus>('loading');
    const [error, setError] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);

    const load = useCallback(async () => {
        if (!scope.domain) return;
        try {
            setList(await helper.listNorms(scope));
            setStatus('ready');
        } catch (reason) {
            setError(plansErrorText(reason, PLANS_BY_DAY_ERRORS.load));
            setStatus('error');
        }
    }, [scope]);

    useEffect(() => {
        void load();
    }, [load]);

    const run = useCallback(
        async (action: () => Promise<unknown>, fallback: string) => {
            setBusy(true);
            setError(null);
            try {
                await action();
                dispatch(plansActions.readyPlansCleared());
                await load();
                return true;
            } catch (reason) {
                setError(plansErrorText(reason, fallback));
                return false;
            } finally {
                setBusy(false);
            }
        },
        [dispatch, load],
    );

    const add = useCallback(
        (norm: PlanNormAddRequest) =>
            run(() => helper.addNorm(scope, norm), PLANS_BY_DAY_ERRORS.save),
        [run, scope],
    );

    const remove = useCallback(
        (id: string) =>
            run(() => helper.deleteNorm(scope, id), PLANS_BY_DAY_ERRORS.delete),
        [run, scope],
    );

    return { list, status, error, busy, add, remove, reload: load };
};
