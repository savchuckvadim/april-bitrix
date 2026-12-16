export { plansReducer } from './model/plans-slice';
export { loadPlansData } from './model/plans-thunks';
export { usePlansData } from './hooks/use-plans-data';
// Включённые показатели планов без запуска загрузки (страница настроек отчёта)
export { useLoadedEnabledPlanCodes } from './hooks/use-loaded-enabled-plan-codes';
export { usePlanAchievement } from './hooks/use-plan-achievement';
export { useHasUserPlans } from './hooks/use-has-user-plans';
export { PlansSettingsControl } from './ui/PlansSettingsControl';
// Раздел «Планы» в «Настройках отчёта»: показатели и цели либо нормы и календарь
export { PlansIndicatorsForm } from './ui/PlansIndicatorsForm';
export { PlansByDayPanel } from './ui/by-day/PlansByDayPanel';
export { usePlansSettings } from './hooks/use-plans-settings';
export { PlansAchievementTable } from './ui/PlansAchievementTable';
export { PlansAggregateTiles } from './ui/PlansAggregateTiles';
export { PlanProgressCell } from './ui/PlanProgressCell';
export { UserPlansProgress } from './ui/UserPlansProgress';
export {
    aggregateCells,
    buildPlanRatingDataset,
    buildUserAchievementCells,
    enabledIndicators,
    planExpectedShare,
    planScopeUserIds,
    rowsWithAnyPlan,
} from './lib/plan-achievement.util';
export type { PlanFactSources } from './lib/plan-fact.util';
export { usePlanAnnotations } from './hooks/use-plan-annotations';
// Колонки планов слева от факта: таблицы вкладок, итоги, строки Excel
export { usePlanColumns } from './hooks/use-plan-columns';
export type { PlanColumns } from './hooks/use-plan-columns';
export {
    achievementByUser,
    defaultPlanColumnLabel,
    insertPlanColumns,
    planCellValue,
    planColumnHint,
    planColumnLabel,
    tablePlanColumnSpecs,
} from './lib/plan-columns.util';
export type {
    PlanColumnSpec,
    PlanColumnsGate,
    PlanColumnValue,
} from './lib/plan-columns.util';
export type { PlanColumnsTab } from './lib/plan-columns.consts';
export { usePlansVisibility } from './hooks/use-plans-visibility';
export { PLANS_BLOCK_ID, PLANS_SETTINGS_SECTION } from './lib/plans.data';
export type {
    EnabledPlanIndicator,
    PlanAchievementCell,
    PlanAchievementRow,
} from './lib/plan-achievement.util';
export {
    buildPlanAnnotations,
    mergePlanAnnotations,
} from './lib/plan-annotations.util';
export {
    buildPlansExcelPayload,
    type PlansExcelPayload,
} from './lib/plan-excel.util';
export { formatPlanPercent, formatPlanValue, planTone } from './lib/plans.data';
// Пересчёт цели на произвольный диапазон — нужен дневному дайджесту.
export { planForRange } from './lib/plan-period.util';
// Планы по дням: готовые числа бэка вместо пересчёта целей
export {
    aggregatePlanGap,
    ownEntry,
    ownReadyPlans,
    readyPlanGap,
    resolvePlanValue,
    readyPlanValue,
} from './lib/ready-plans.util';
export {
    selectPlansByDayFor,
    selectReadyPlansStatusFor,
} from './model/plans.selectors';
export { useEnsureReadyPlans } from './hooks/use-ensure-ready-plans';
// Дозапрос готовых планов идёт или упал: «планы не загрузились», не «не задан»
export { READY_PLANS_GAP_TEXT } from './lib/plans-by-day.texts';
export type {
    ReadyPlansByUser,
    ReadyPlansStatus,
    ReadyPlansStatusByUser,
} from './model/plans-by-day.types';
