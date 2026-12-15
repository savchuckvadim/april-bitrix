'use client';

import { useCallback } from 'react';
import { useAppDispatch, useAppSelector } from '@/modules/app/lib/hooks/redux';
import {
    canShiftQuickPeriodForward,
    isQuickPeriodMode,
    periodAnchor,
    shiftQuickPeriod,
    switchPeriodMode,
    type QuickPeriodMode,
    type QuickPeriodStep,
} from '@/modules/entities/report/lib/quick-period.util';
import { quickPeriodLabel } from '@/modules/entities/report/lib/quick-period-label.util';
import { QUICK_PERIOD_REQUEST_DELAY_MS } from '../lib/quick-period.consts';
import { activeReportDataNeeds } from '../model/report-data-demand';
import { applyQuickPeriod } from '../model/quick-period.thunk';

/**
 * Быстрые периоды в шапке отчёта: текущий режим (у диапазона — нет),
 * подпись периода, доступность стрелок и действия. Выбор режима — день /
 * неделя / месяц показанного периода, применяется сразу; стрелки — соседний
 * период того же режима: подпись сразу, запрос — после паузы в нажатиях. Видны, только когда период управляет данными вкладки
 * («Дайджест», «Финансы», «AI аналитика» читают свои запросы).
 */
export const useQuickPeriod = () => {
    const dispatch = useAppDispatch();
    const date = useAppSelector(state => state.report.date);
    const tab = useAppSelector(state => state.reportType.current);
    const needs = activeReportDataNeeds(tab);
    const today = new Date();
    const mode: QuickPeriodMode | null = isQuickPeriodMode(date.mode)
        ? date.mode
        : null;
    const anchor = periodAnchor(date, today);

    const anchorDay = date.anchor;
    const fromDay = date.from;
    const toDay = date.to;
    const currentMode = date.mode;

    // Режим — того периода, что показан (не прыжок на сегодня); сразу.
    const selectMode = useCallback(
        (next: QuickPeriodMode) => {
            const shown = {
                mode: currentMode,
                from: fromDay,
                to: toDay,
                ...(anchorDay ? { anchor: anchorDay } : {}),
            };
            dispatch(
                applyQuickPeriod(switchPeriodMode(shown, next, new Date())),
            );
        },
        [dispatch, currentMode, fromDay, toDay, anchorDay],
    );

    const shift = useCallback(
        (step: QuickPeriodStep) => {
            if (!mode) return;
            const now = new Date();
            const from = periodAnchor(
                { anchor: anchorDay, from: fromDay },
                now,
            );
            const next = shiftQuickPeriod(mode, from, step, now);
            // Подпись — сразу, запрос — когда нажатия прекратились
            if (next) {
                dispatch(
                    applyQuickPeriod(next, {
                        delayMs: QUICK_PERIOD_REQUEST_DELAY_MS,
                    }),
                );
            }
        },
        [dispatch, mode, anchorDay, fromDay],
    );

    return {
        isVisible: needs.events || needs.callings,
        mode,
        label: quickPeriodLabel(date, today),
        canShift: mode !== null,
        canForward:
            mode !== null && canShiftQuickPeriodForward(mode, anchor, today),
        selectMode,
        shift,
    };
};
