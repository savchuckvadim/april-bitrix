'use client';

import { useCallback, useEffect, useState } from 'react';
import { PlansByDayHelper } from '../lib/api/plans-by-day-helper';
import { plansErrorText } from '../lib/plans-error.util';
import { PLANS_BY_DAY_ERRORS } from '../lib/plans-by-day.texts';
import type {
    PlanCommonNormRequest,
    PlanNormAddRequest,
    PlanNormsList,
} from '../model/plans-by-day.types';
import { usePlansByDayRun } from './use-plans-by-day-run';

const helper = new PlansByDayHelper();

export type PlanNormsStatus = 'loading' | 'ready' | 'error';

/**
 * Нормы планов портала с историей: список, добавление версии с даты и
 * удаление будущей. Список — как ответил сервер: нормы сотрудников не из
 * своих отделов он не отдаёт. После правки список перечитывается,
 * готовые планы отчёта сбрасываются (их посчитают заново), а версия норм
 * растёт — календарь месяца перечитывает планы дней.
 */
export const usePlanNorms = () => {
    const { scope, busy, error, setError, run } = usePlansByDayRun();
    const [list, setList] = useState<PlanNormsList | null>(null);
    const [status, setStatus] = useState<PlanNormsStatus>('loading');

    const load = useCallback(async () => {
        if (!scope) {
            setError(PLANS_BY_DAY_ERRORS.session);
            setStatus('error');
            return;
        }
        try {
            setList(await helper.listNorms(scope));
            setStatus('ready');
        } catch (reason) {
            setError(plansErrorText(reason, PLANS_BY_DAY_ERRORS.load));
            setStatus('error');
        }
    }, [scope, setError]);

    useEffect(() => {
        void load();
    }, [load]);

    const add = useCallback(
        (norm: PlanNormAddRequest) =>
            run({
                action: current => helper.addNorm(current, norm),
                fallback: PLANS_BY_DAY_ERRORS.save,
                reload: load,
                normsChanged: true,
            }),
        [run, load],
    );

    const remove = useCallback(
        (id: string) =>
            run({
                action: current => helper.deleteNorm(current, id),
                fallback: PLANS_BY_DAY_ERRORS.delete,
                reload: load,
                normsChanged: true,
            }),
        [run, load],
    );

    // Одна норма для всех с исключениями: правка норм, как добавление.
    const applyCommon = useCallback(
        (request: PlanCommonNormRequest) =>
            run({
                action: current => helper.applyCommonNorm(current, request),
                fallback: PLANS_BY_DAY_ERRORS.save,
                reload: load,
                normsChanged: true,
            }),
        [run, load],
    );

    return {
        list,
        status,
        error,
        busy,
        add,
        remove,
        applyCommon,
        reload: load,
    };
};
