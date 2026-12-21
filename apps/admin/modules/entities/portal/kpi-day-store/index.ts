/** Хранилище показателей KPI по дням: блок в карточке портала. */
export { KpiDayStoreCard } from './ui/KpiDayStoreCard/KpiDayStoreCard';
// Месяц дней — общий с блоком Google-таблицы KPI (дни портала те же).
export { currentMonth, monthPeriod } from './lib/kpi-day-store-view';
export type {
    KpiDayStoreJobsResult,
    KpiDayStoreMode,
    KpiDayStoreStatus,
} from './model';
