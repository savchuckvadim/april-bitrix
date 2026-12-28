import type { SavedReportFilterDto } from '@workspace/nest-kpi-report-sales-api';
import type { RootState } from '@/modules/app/model/store';
import type { SaveReportFilterRequest } from '@/modules/entities/report/lib/api/saved-filter.types';
import {
    EReportDateMode,
    ReportDateType,
    type ReportPeriod,
} from '@/modules/entities/report/model/types/report/report-type';
import type { SalesDepartment } from '@/modules/entities/department/model';
import { buildSelectionV2 } from '@/modules/entities/department/lib/utils/selection.util';
import type { ReportFilterValues } from '../model/filter-draft/report-filter-draft.types';
import { readActiveFilterValues, resolveDraftUsers } from './filter-draft.util';

/** Период → формат сохранённого фильтра (v2-режим custom ↔ фронтовый range). */
export const toSavedDates = (
    date: ReportPeriod,
): SavedReportFilterDto['dates'] => {
    if (date.mode === EReportDateMode.RANGE) {
        return {
            mode: 'custom',
            from: date[ReportDateType.FROM],
            to: date[ReportDateType.TO],
        };
    }
    return { mode: date.mode as SavedReportFilterDto['dates']['mode'] };
};

/**
 * Значения, которые сохраняет кнопка «Сохранить фильтр». Кнопка видна только
 * при открытой панели, поэтому пока открыт черновик — сохраняется он (с тем же
 * правилом «никто не выбран = все видимые», что и при «Применить»), иначе —
 * действующий фильтр.
 *
 * Действия берутся из черновика, только когда их список загружен. Список
 * приходит с событиями: на вкладке без событий панель действий не показывает,
 * и в черновике их нет. Тогда сохраняется прежний выбор — уже сохранённый,
 * а если его не было — действующий; пустой набор стёр бы выбор пользователя.
 */
export const selectFilterValuesToSave = (
    state: Pick<RootState, 'report' | 'department' | 'reportFilterDraft'>,
): ReportFilterValues => {
    const { report, department, reportFilterDraft: draft } = state;
    if (!draft.isOpen) {
        return readActiveFilterValues(report, department.current);
    }
    return {
        date: draft.date,
        userIds: resolveDraftUsers(draft.userIds, department.items).map(user =>
            Number(user.ID),
        ),
        actionCodes: report.actions.items.length
            ? draft.actionCodes
            : [...(report.savedFilter ?? report.filter)],
    };
};

/**
 * Запрос сохранения фильтра в формате v2 (structural selection).
 * legacyUserIds заполняется всегда — бэк зеркалирует старые колонки,
 * поэтому legacy online-флоу остаётся рабочим (путь отката).
 * followsPortalColumns — колонки те же, что у портала (isPortalColumnsSet).
 */
export const buildSaveFilterDto = (
    owner: { domain: string; userId: number },
    values: ReportFilterValues,
    departments: SalesDepartment[],
    followsPortalColumns = false,
): SaveReportFilterRequest => {
    const selectedIds = new Set(values.userIds);
    return {
        domain: owner.domain,
        userId: owner.userId,
        filter: {
            version: 2,
            actions: values.actionCodes,
            dates: toSavedDates(values.date),
            selection: buildSelectionV2(departments, selectedIds),
            legacyUserIds: [...selectedIds],
            ...(followsPortalColumns ? { followsPortalColumns } : {}),
        },
    };
};
