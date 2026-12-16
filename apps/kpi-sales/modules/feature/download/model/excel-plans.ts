/**
 * Планы для Excel из стора (зеркало UI): включённые показатели, доступ и
 * достижение сотрудников области видимости среди выгружаемых строк.
 * Из них собираются и колонки планов основного листа, и лист «Планы».
 */
import type { RootState } from '@/modules/app/model/store';
import { selectIsPublic } from '@/modules/app/model/selectors';
import { selectAccessContext } from '@/modules/app/lib/access/use-access';
import { checkAccess, EAccessFeature } from '@/modules/shared/access';
import type { ReportData } from '@/modules/entities/report';
import type { ReportCallingData } from '@/modules/entities/calling-statistics';
import { financeEmployeeName } from '@/modules/entities/finance';
import {
    buildUserAchievementCells,
    enabledIndicators,
    hasUnknownPlans,
    planScopeUserIds,
    type EnabledPlanIndicator,
    type PlanAchievementRow,
} from '../../plans/lib/plan-achievement.util';
import type { PlanFactSources } from '../../plans/lib/plan-fact.util';
import {
    selectPlansByDayFor,
    selectReadyPlansStatusFor,
} from '../../plans/model/plans.selectors';
import type { PlanColumnsTab } from '../../plans/lib/plan-columns.consts';
import {
    tablePlanColumnSpecs,
    type PlanColumnSpec,
} from '../../plans/lib/plan-columns.util';

export interface ExcelPlansContext {
    /** Включённые показатели с портальными названиями и периодами. */
    indicators: EnabledPlanIndicator[];
    /** Доступ к планам (PLANS_VIEW). */
    canView: boolean;
    /** Видит планы всех (PLANS_VIEW_ALL) — колонки планов только у него. */
    canViewAll: boolean;
    /**
     * Достижение сотрудников области видимости (рядовой — только своя
     * строка); без доступа или без показателей — пусто.
     */
    rows: PlanAchievementRow[];
    /**
     * Планы части сотрудников неизвестны и после ожидания (планы по дням:
     * дозапрос упал или не успел — prepareExcelPlans). Тогда планов в файле
     * нет вовсе — ни колонок, ни листа «Планы»: «—» в Excel значит «план не
     * задан», а неполные суммы выглядели бы настоящими. Пользователь видит
     * уведомление (DOWNLOAD_TEXTS.plansNotLoaded).
     */
    plansUnknown: boolean;
}

type ExcelPlansAccess = Pick<
    ExcelPlansContext,
    'indicators' | 'canView' | 'canViewAll'
>;

/** Доступ к планам и включённые показатели (зеркало UI). */
const selectExcelPlansAccess = (state: RootState): ExcelPlansAccess => {
    const accessCtx = selectAccessContext(state);
    return {
        indicators: enabledIndicators(
            state.plans.catalog,
            state.plans.indicators,
        ),
        canView: checkAccess(EAccessFeature.PLANS_VIEW, accessCtx),
        canViewAll: checkAccess(EAccessFeature.PLANS_VIEW_ALL, accessCtx),
    };
};

/**
 * Сотрудники области видимости планов среди выгружаемых visibleIds
 * (рядовой — только своя строка); без доступа или показателей — никого.
 */
const excelPlanUserIds = (
    state: RootState,
    access: ExcelPlansAccess,
    visibleIds: readonly number[],
): number[] =>
    access.canView && access.indicators.length
        ? planScopeUserIds(
              visibleIds,
              access.canViewAll,
              Number(state.department.currentUser?.userId ?? 0),
          )
        : [];

/**
 * Чьи планы попадут в Excel среди выгружаемых visibleIds — их готовые
 * планы и ждём перед сборкой файла (prepareExcelPlans).
 */
export const selectExcelPlanUserIds = (
    state: RootState,
    visibleIds: readonly number[],
): number[] =>
    excelPlanUserIds(state, selectExcelPlansAccess(state), visibleIds);

/** Планы выгружаемых сотрудников visibleIds. */
export const selectExcelPlansContext = (
    state: RootState,
    report: ReportData[],
    callings: ReportCallingData[],
    visibleIds: readonly number[],
): ExcelPlansContext => {
    const access = selectExcelPlansAccess(state);
    const { indicators } = access;
    if (!access.canView || !indicators.length) {
        return { ...access, rows: [], plansUnknown: false };
    }
    const scopedIds = excelPlanUserIds(state, access, visibleIds);
    const factSources: PlanFactSources = {
        report,
        callings,
        airtime: state.airtime.team.data,
        financeEmployees: state.finance.closed.report?.employees ?? [],
    };
    const { from, to } = state.report.date;
    const plansByDay = selectPlansByDayFor(state, from, to);
    const planStatus = selectReadyPlansStatusFor(state, from, to);
    const rows = scopedIds.map(userId => ({
        userId,
        userName: financeEmployeeName(state.department.items, userId),
        cells: buildUserAchievementCells(
            indicators,
            state.plans.targetsByUser[userId],
            factSources,
            userId,
            from,
            to,
            plansByDay,
            planStatus,
        ),
    }));
    return { ...access, rows, plansUnknown: hasUnknownPlans(rows) };
};

/**
 * Колонки планов выгружаемой таблицы: флаг таблицы из настроек портала,
 * скрытые коды, доступ; на публичной странице и при неизвестных планах
 * (plansUnknown) — нет.
 */
export const selectExcelPlanColumnSpecs = (
    state: RootState,
    tab: PlanColumnsTab,
    context: ExcelPlansContext,
): PlanColumnSpec[] =>
    context.plansUnknown
        ? []
        : tablePlanColumnSpecs(tab, context.indicators, {
              isPublic: selectIsPublic(state),
              canView: context.canView,
              canViewAll: context.canViewAll,
              flags: state.portalView.view,
              hiddenCodes: state.portalView.view.planColumnsHidden,
          });
