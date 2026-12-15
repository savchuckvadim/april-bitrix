import { createSelector } from '@reduxjs/toolkit';
// Прямые пути к селекторам, не барели фич: те тянут слушатели и thunks.
import { selectReportTablePersonal } from '@/modules/feature/ui-settings/model/ui-settings.selectors';
import { selectPortalTableDefaults } from '@/modules/feature/portal-view/model/portal-view.selectors';
import { resolveReportTableView } from '../lib/report-table-view-resolve.util';

/**
 * Действующий вид таблиц отчёта: личный выбор сотрудника, а где он не
 * выбирал — вид портала по умолчанию. Тот же объект, пока не поменялись ни
 * личные настройки, ни вид портала (декоратор таблиц не пересобирается).
 */
export const selectReportTableView = createSelector(
    [selectReportTablePersonal, selectPortalTableDefaults],
    resolveReportTableView,
);
