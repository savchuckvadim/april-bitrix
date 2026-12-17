'use client';

import { useCallback, useEffect, useState } from 'react';
import { useAppSelector } from '@/modules/app/lib/hooks/redux';
import { PlansByDayHelper } from '../lib/api/plans-by-day-helper';
import {
    calendarForMonth,
    createRequestSequence,
    loadPlanCalendar,
    type PlanCalendarFetch,
} from '../lib/plan-calendar-load.util';
import { PLANS_BY_DAY_ERRORS } from '../lib/plans-by-day.texts';
import type {
    PlanCalendar,
    PlanDaySaveRequest,
    PlanOverrideSaveRequest,
} from '../model/plans-by-day.types';
import { selectPlanNormsRevision } from '../model/plans.selectors';
import {
    usePlansByDayRun,
    type PlansByDayEdit,
} from './use-plans-by-day-run';

const helper = new PlansByDayHelper();

const fetchCalendar: PlanCalendarFetch = (scope, month, userIds, codes) =>
    helper.calendar(scope, month, userIds, codes);

/**
 * Календарь планов месяца: сотрудники × дни — отметки, правки и план дня
 * по показателям; сохранение дня и правки числа. Строки — как ответил
 * сервер: сотрудников не из своих отделов он молча отбрасывает. После
 * правки календарь перечитывается, готовые планы отчёта сбрасываются;
 * после правки норм (добавили или удалили версию) — тоже перечитывается.
 * Нет сотрудников — загрузки нет; ответ за прежний месяц (сменили, пока
 * он шёл) не пишется — см. loadPlanCalendar. Отдаётся только календарь
 * выбранного месяца (calendarForMonth): пока новый грузится или если он не
 * загрузился, сетки прежнего нет — и править в чужом месяце нечего.
 */
export const usePlanCalendar = (
    month: string,
    userIds: readonly number[],
    codes: readonly string[],
) => {
    const { scope, busy, error, setError, run } = usePlansByDayRun();
    const normsRevision = useAppSelector(selectPlanNormsRevision);
    const [calendar, setCalendar] = useState<PlanCalendar | null>(null);
    const [loading, setLoading] = useState(() => userIds.length > 0);
    const [sequence] = useState(createRequestSequence);
    const idsKey = userIds.join(',');
    const codesKey = codes.join(',');

    const load = useCallback(
        () =>
            loadPlanCalendar(
                {
                    scope,
                    month,
                    userIds: idsKey ? idsKey.split(',').map(Number) : [],
                    codes: codesKey ? codesKey.split(',') : [],
                },
                fetchCalendar,
                sequence,
                { setCalendar, setLoading, setError },
            ),
        [scope, setError, month, idsKey, codesKey, sequence],
    );

    // Поправили нормы (карточка норм — версия норм в сторе) — план дня
    // другой: тот же месяц перечитывается. Правки дней версию не трогают —
    // календарь перечитывает их сам (reload правки), второго запроса нет.
    useEffect(() => {
        void load();
    }, [load, normsRevision]);

    // Ушли с экрана — ответ запроса в полёте уже не пишется.
    useEffect(
        () => () => {
            sequence.start();
        },
        [sequence],
    );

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
        calendar: calendarForMonth(calendar, month),
        loading,
        error,
        busy,
        saveDay,
        saveOverride,
        deleteOverride,
    };
};
