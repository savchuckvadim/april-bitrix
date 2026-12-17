import type { Dispatch, UnknownAction } from '@reduxjs/toolkit';
import type { PlansByDayScope } from '../lib/api/plans-by-day-helper';
import { plansErrorText } from '../lib/plans-error.util';
import { PLANS_BY_DAY_ERRORS } from '../lib/plans-by-day.texts';
import { plansActions } from './plans-slice';

/** Правка: запрос от имени пользователя сессии, текст ошибки и перечитка. */
export interface PlansByDayEdit {
    action: (scope: PlansByDayScope) => Promise<unknown>;
    /** Текст, если сервер не пояснил ошибку по-русски. */
    fallback: string;
    /** Перечитать экран после правки. */
    reload: () => Promise<void>;
    /**
     * Правили нормы (добавили или удалили версию): после успеха растёт
     * версия норм — календарь месяца перечитается сам. Правки дней её не
     * трогают: календарь перечитывает себя своим reload.
     */
    normsChanged?: boolean;
}

/** Где идёт правка: портал и пользователь сессии, стор, «занято», ошибка. */
export interface PlansByDayEditEnv {
    scope: PlansByDayScope | null;
    dispatch: Dispatch<UnknownAction>;
    setBusy: (busy: boolean) => void;
    setError: (error: string | null) => void;
}

/**
 * Правка планов по дням (нормы, календарь). Прошла — готовые планы отчёта
 * сбрасываются (их посчитают заново), у правки норм растёт версия норм, и
 * экран перечитывается; не прошла — текст сервера как есть (отказ по
 * периметру), 401 — «Переоткройте приложение из Битрикс24». Без
 * пользователя сессии запрос не уходит.
 */
export const runPlansByDayEdit = async (
    { action, fallback, reload, normsChanged }: PlansByDayEdit,
    { scope, dispatch, setBusy, setError }: PlansByDayEditEnv,
): Promise<boolean> => {
    if (!scope) {
        setError(PLANS_BY_DAY_ERRORS.session);
        return false;
    }
    setBusy(true);
    setError(null);
    try {
        await action(scope);
        dispatch(plansActions.readyPlansCleared());
        if (normsChanged) dispatch(plansActions.planNormsChanged());
        await reload();
        return true;
    } catch (reason) {
        setError(plansErrorText(reason, fallback));
        return false;
    } finally {
        setBusy(false);
    }
};
