'use client';

import { useEffect, useMemo } from 'react';
import { useAppDispatch, useAppSelector } from '@/modules/app/lib/hooks/redux';
import { scheduleReadyPlansEnsure } from '../lib/ready-plans-ensure.util';
import {
    selectCanEnsureReadyPlans,
    selectReadyPlansEnsureDelay,
    selectUnknownReadyPlansKey,
} from '../model/plans.selectors';
import { ensureReadyPlans } from '../model/ready-plans.thunks';

/**
 * Дозапрос готовых планов периода (планы по дням) для экрана, которому их
 * не принёс ответ отчёта: дайджест, отчёт сотрудника, отчёт после правки
 * норм. Ответ KPI-отчёта приносит планы только за свой период
 * (report.date), поэтому ждём его, лишь когда просим тот же период и отчёт
 * считается; тот же период после расчёта — с небольшой паузой; другой
 * период (дайджест: «date|date») — сразу (readyPlansEnsureDelay). Пока
 * планов нет, ячейки пишут «загружаем», а не «план не задан» (readyPlanGap).
 *
 * Сотрудники снова стали неизвестны (планы сброшены правкой норм, период
 * вытеснен из стора, хвост сверх предела одного запроса) — спрашиваем ещё
 * раз: набор неизвестных — в зависимостях эффекта.
 *
 * Упавший дозапрос («планы не загрузились») повторяется при следующем
 * обращении, но не чаще раза в READY_PLANS_RETRY_COOLDOWN_MS — отметка
 * попытки лежит в сторе (ensureReadyPlans), а не в экземпляре хука: секция,
 * которую то показывают, то убирают, не гоняет ручку по кругу.
 */
export const useEnsureReadyPlans = (
    userIds: readonly number[],
    from: string,
    to: string,
): void => {
    const dispatch = useAppDispatch();
    const canEnsure = useAppSelector(selectCanEnsureReadyPlans);
    const delay = useAppSelector(state =>
        selectReadyPlansEnsureDelay(state, from, to),
    );
    const idsKey = [...new Set(userIds)].sort((a, b) => a - b).join(',');
    const ids = useMemo(
        () => (idsKey ? idsKey.split(',').map(Number) : []),
        [idsKey],
    );
    const unknownKey = useAppSelector(state =>
        selectUnknownReadyPlansKey(state, ids, from, to),
    );

    // unknownKey в теле эффекта не нужен: его смена — повод спросить снова
    useEffect(() => {
        if (!canEnsure || !ids.length || !from || !to) return;
        return scheduleReadyPlansEnsure(
            delay,
            () => void dispatch(ensureReadyPlans(ids, from, to)),
        );
    }, [dispatch, canEnsure, delay, ids, from, to, unknownKey]);
};
