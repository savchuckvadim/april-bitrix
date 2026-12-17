// Спиннер консолидирован в @workspace/april-ui (локальная копия удалена;
// в ней размер large задавался несуществующим классом h-18) — реэкспорт
// под прежним именем для существующих импортов.
export { Spinner as Preloader } from '@workspace/april-ui/feedback';
export { Processing } from './processing/ui/Processing';
export { ProcessingModern } from './processing/ui/variants/ProcessingModern';
export { ProcessingAurora } from './processing/ui/variants/ProcessingAurora';
export { ProcessingLiquid } from './processing/ui/variants/ProcessingLiquid';
export { ProcessingBends } from './processing/ui/variants/ProcessingBends';
export { GradientCountdown } from '@workspace/april-ui/feedback';
export * from './lib/ui-settings-touch';
// RTable консолидирован в @workspace/april-ui (единственная реализация;
// прежняя локальная копия удалена) — реэкспорт для существующих импортов.
export { RTable } from '@workspace/april-ui';
export type { RTableProps, RTableAnnotation } from '@workspace/april-ui';
export {
    CompanyColorBadge,
    companyColorLabel,
} from './ui/CompanyColorBadge';
export type { CompanyPerspectiveColor } from './ui/CompanyColorBadge';
export { GlassActionStatus } from './ui/GlassActionStatus';
// Место блока отчёта, пока данных нет: «грузится» или «не загрузились»
export { SourceStatusNote } from './ui/SourceStatusNote';
export type { SourceStatusNoteStatus } from './ui/SourceStatusNote';
export type { GlassActionStatusKind } from './ui/GlassActionStatus';
// Кнопка шапки отчёта: иконка в рамке, название — в подсказке
export { HeaderAction } from './ui/HeaderAction';
export type { HeaderActionProps } from './ui/HeaderAction';
// Каркас страниц без обвязки отчёта: облегчённая шапка и ряд вкладок под ней
export { PageFrame } from './ui/PageFrame';
export { PageHeader } from './ui/PageHeader';
export type { PageHeaderProps } from './ui/PageHeader';
export {
    PAGE_HEADER_PAD_CLASS,
    PAGE_HEADER_ROW_CLASS,
    PAGE_BODY_CLASS,
    PAGE_TABS_ROW_CLASS,
} from './ui/page-layout.classes';

export * from './telegram/type/telegram.type';
export * from './telegram/lib/tlegram-bot';
export * from './lib/hooks/use-persisted-selection';
export * from './lib/merged-actions.util';
// Коды подколонок отчёта («в т. ч. <признак>», разрез по типу клиента)
export * from './lib/kpi-breakdown-codes.util';
export * from './lib/kpi-tag-indicator-codes.util';
// Графики: показ только когда портал разрешил и экран не телефон
export { chartsVisible, effectiveChartView } from './lib/charts-visibility/charts-visibility';
export {
    ChartsVisibilityProvider,
    useChartsVisible,
} from './lib/charts-visibility/charts-visibility.context';
export { ChartsGate } from './ui/ChartsGate';
// Сведения о расчёте отчёта (дата расчёта, период закрыт) из ответа сервера
export * from './lib/calculation-info/calculation-info';
// Свои названия показателей при показе (ключи ev:/call:/plan:, функция названий)
export * from './lib/indicator-labels';
// Дополнение строк и итогов таблиц колонками (колонки планов)
export type {
    TableRowsDecorator,
    TableTotalsDecorator,
    TableView,
    TableViewDecorator,
} from './lib/table-decorators';
// Итоговая таблица показателей (сумма по колонкам)
export { ReportTotalTable } from './ui/ReportTotalTable';
