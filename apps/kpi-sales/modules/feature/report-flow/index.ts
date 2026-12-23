// Фича-оркестратор отчёта: кросс-entity thunks (department + report +
// calling-statistics + сохранённые фильтры), listener-цепочка загрузки и
// черновик фильтра (панель правит его, «Применить» переносит в действующий
// фильтр). Слайс черновика подключает стор прямым путём. Запросы отчёта идут
// «по необходимости»: карта нужд вкладки решает, какие данные запрашивать и
// что блокирует страницу. Сведения о расчёте (дата, период закрыт) идут из
// ответа и WS-события в слайсы; шапка показывает дату расчёта, а кнопка
// «Пересчитать» (руководителям) запрашивает нужные вкладке источники заново.
export * from './model/report-flow-thunks';
export * from './model/calling-statistics-flow-thunk';
export * from './model/ensure-report-data.thunk';
export * from './model/recalculate-report-data.thunk';
// Ошибка загрузки: упавший ключ сам не повторяется, «Повторить» — явно
export * from './model/retry-failed-report-data.thunk';
export {
    selectCallingsSourceStatus,
    selectEventsSourceStatus,
} from './model/report-source-status.selectors';
export {
    combineReportSourceStatuses,
    reportSourceStatus,
} from './lib/report-source-status.util';
export type { ReportSourceStatus } from './lib/report-source-status.util';
// Периоды в шапке («День / Неделя / Месяц» — режим фильтра; стрелки —
// навигация поверх фильтра; «К текущему») и подсказка в панели фильтров
export {
    returnToFilterPeriod,
    selectQuickPeriodMode,
    shiftReportPeriod,
} from './model/quick-period.thunk';
// «Показать с даты» (пустая AI-матрица): фильтр — «Диапазон» с этой даты
export { showReportFromDate } from './model/show-report-from-date.thunk';
export { useQuickPeriod } from './hooks/use-quick-period';
export type { QuickPeriodControls } from './hooks/use-quick-period';
export { getReportDataNeeds } from './lib/report-data-needs.util';
export type { ReportDataNeeds } from './lib/report-data-needs.util';
export { isActionsFilterVisibleOnTab } from './lib/report-filter-sections.util';
export { resolveCalculatedAt } from './lib/calculation-notice.util';
export type { CalculationSources } from './lib/calculation-notice.util';
export * from './model/listeners';
export * from './model/filter-draft/report-filter-draft.thunks';
export { reportFilterDraftActions } from './model/filter-draft/report-filter-draft.slice';
export type {
    ReportFilterDraftState,
    ReportFilterValues,
} from './model/filter-draft/report-filter-draft.types';
export * from './hooks/use-report-flow';
export * from './hooks/use-save-filter';
export * from './hooks/use-report-filter-draft';
export * from './hooks/use-report-filter-panel';
export * from './hooks/use-report-data-demand';
export * from './hooks/use-report-calculation';
export * from './hooks/use-report-recalculate';
export * from './hooks/use-report-load-errors';
// Отчёт по частям: подпись предварительных цифр в шапке («Данные на … — обновляем…»)
export * from './hooks/use-report-provisional-note';
export type { ReportProvisionalNoteView } from './lib/report-provisional-note.util';
