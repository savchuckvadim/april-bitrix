import type { AppThunk } from '@/modules/app/model/store';
import type { ReportData } from '@/modules/entities/report';
import type { ReportCallingData } from '@/modules/entities/calling-statistics';
// Прямой путь, не барель фичи планов: барель тянет её UI.
import { waitReadyPlans } from '../../plans/model/ready-plans.thunks';
import { EXCEL_READY_PLANS_WAIT_MS } from '../lib/download.consts';
import { DOWNLOAD_TEXTS } from '../lib/download.texts';
import {
    selectExcelPlansContext,
    selectExcelPlanUserIds,
    type ExcelPlansContext,
} from './excel-plans';

/** Планы для Excel и уведомление пользователю (null — сказать нечего). */
export interface ExcelPlansPrepared {
    context: ExcelPlansContext;
    notice: string | null;
}

/**
 * Планы для Excel перед сборкой файла. При планах по дням сначала ждём
 * готовые планы выгружаемых сотрудников за период отчёта (waitReadyPlans,
 * не дольше EXCEL_READY_PLANS_WAIT_MS): экран мог их ещё не спросить или
 * ждать ответа. Не пришли и за это время (ручка упала, не успела) — в
 * файле планов нет (plansUnknown), пользователю — уведомление. Планы по
 * дням выключены — не ждём: план из целей, как и раньше. Планов в файле
 * не будет и так (wantsPlans = false: колонки планов выключены, блок
 * «Планы» скрыт) — не ждём и не предупреждаем.
 */
export const prepareExcelPlans =
    (
        report: ReportData[],
        callings: ReportCallingData[],
        visibleIds: readonly number[],
        wantsPlans = true,
    ): AppThunk<Promise<ExcelPlansPrepared>> =>
    async (dispatch, getState) => {
        const state = getState();
        const userIds =
            state.plans.byDay && wantsPlans
                ? selectExcelPlanUserIds(state, visibleIds)
                : [];
        if (userIds.length) {
            const { from, to } = state.report.date;
            await dispatch(
                waitReadyPlans(userIds, from, to, EXCEL_READY_PLANS_WAIT_MS),
            );
        }
        const context = selectExcelPlansContext(
            getState(),
            report,
            callings,
            visibleIds,
        );
        return {
            context,
            notice:
                wantsPlans && context.plansUnknown
                    ? DOWNLOAD_TEXTS.plansNotLoaded
                    : null,
        };
    };
