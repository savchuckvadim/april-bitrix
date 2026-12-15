'use client';

import { useCallback } from 'react';
import { useAppDispatch, useAppSelector } from '@/modules/app/lib/hooks/redux';
import type {
    QuickPeriodMode,
    QuickPeriodStep,
} from '@/modules/entities/report/lib/quick-period.util';
// Прямой путь до селектора, не барель фичи: барель тянет её UI.
import { selectQuickPeriodsEnabled } from '@/modules/feature/portal-view/model/portal-view.selectors';
import { buildQuickPeriodView } from '../lib/quick-period-view.util';
import { activeReportDataNeeds } from '../model/report-data-demand';
import {
    returnToFilterPeriod,
    selectQuickPeriodMode,
    shiftReportPeriod,
} from '../model/quick-period.thunk';

/**
 * Периоды отчёта для шапки и панели фильтров (решение владельца 15.12):
 * вид (см. buildQuickPeriodView) и действия.
 * - selectMode — «День / Неделя / Месяц»: всегда текущий период режима,
 *   режим становится режимом фильтра;
 * - shift — стрелки: соседний период показанного, только навигация,
 *   фильтр не меняется; запрос — после паузы в нажатиях;
 * - returnToCurrent — «К текущему»: снова период фильтра.
 * Компонента в шапке — только при включённой настройке портала.
 */
export const useQuickPeriod = () => {
    const dispatch = useAppDispatch();
    const shown = useAppSelector(state => state.report.date);
    const filter = useAppSelector(state => state.report.filterPeriod);
    const tab = useAppSelector(state => state.reportType.current);
    const enabled = useAppSelector(selectQuickPeriodsEnabled);

    const view = buildQuickPeriodView({
        enabled,
        needs: activeReportDataNeeds(tab),
        shown,
        filter,
        today: new Date(),
    });

    const selectMode = useCallback(
        (mode: QuickPeriodMode) => {
            dispatch(selectQuickPeriodMode(mode));
        },
        [dispatch],
    );
    const shift = useCallback(
        (step: QuickPeriodStep) => {
            dispatch(shiftReportPeriod(step));
        },
        [dispatch],
    );
    const returnToCurrent = useCallback(() => {
        dispatch(returnToFilterPeriod());
    }, [dispatch]);

    return { ...view, selectMode, shift, returnToCurrent };
};

/** Состояние и действия периодов отчёта (см. useQuickPeriod). */
export type QuickPeriodControls = ReturnType<typeof useQuickPeriod>;
