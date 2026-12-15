import type { BXUser } from '@workspace/bx';
import type { ReportState } from '@/modules/entities/report/model/report-slice';
import type { ReportPeriod } from '@/modules/entities/report/model/types/report/report-type';
import { resolveFilterPeriod } from '@/modules/entities/report/lib/period-navigation.util';
import type { ReportFilterValues } from '../model/filter-draft/report-filter-draft.types';

/**
 * Значения действующего фильтра отчёта: период ФИЛЬТРА (не пролистанный
 * стрелками в шапке — см. readActivePeriod) и коды действий — из
 * state.report, сотрудники — из state.department.current. Возвращаются
 * копии — состояние не разделяется.
 */
export const readActiveFilterValues = (
    report: Pick<ReportState, 'filterPeriod' | 'filter'>,
    departmentCurrent: readonly BXUser[],
    today: Date = new Date(),
): ReportFilterValues => ({
    date: readActivePeriod(report, today),
    userIds: departmentCurrent.map(user => Number(user.ID)),
    actionCodes: [...report.filter],
});

/**
 * Период фильтра копией на сегодня: день / неделя / месяц — текущий,
 * «Диапазон» — его даты; без опорной даты и служебного inProcess.
 * Пролистанное стрелками в шапке сюда не попадает: панель фильтров
 * показывает и «Сохранить фильтр» сохраняет период фильтра.
 */
export const readActivePeriod = (
    report: Pick<ReportState, 'filterPeriod'>,
    today: Date = new Date(),
): ReportPeriod => resolveFilterPeriod(report.filterPeriod, today);

const hasSameItems = <T>(a: readonly T[], b: readonly T[]): boolean => {
    const setA = new Set(a);
    const setB = new Set(b);
    return setA.size === setB.size && [...setA].every(item => setB.has(item));
};

/**
 * Отличается ли черновик от действующего фильтра. Сотрудники и действия
 * сравниваются как наборы (порядок не важен), пустой выбор сотрудников
 * сравнивается как есть — он не раскрывается в «всех видимых».
 */
export const isFilterDraftChanged = (
    draft: ReportFilterValues,
    active: ReportFilterValues,
): boolean =>
    draft.date.mode !== active.date.mode ||
    draft.date.from !== active.date.from ||
    draft.date.to !== active.date.to ||
    !hasSameItems(draft.userIds, active.userIds) ||
    !hasSameItems(draft.actionCodes, active.actionCodes);

/**
 * Сотрудники, которых черновик переносит в действующий фильтр: выбранные из
 * видимых. Пустой выбор (или выбор, которого нет среди видимых) — «все
 * видимые»: сервер при пустом списке и так считает всех, и таблица должна
 * показывать то же самое.
 */
export const resolveDraftUsers = (
    userIds: readonly number[],
    visibleUsers: readonly BXUser[],
): BXUser[] => {
    const selected = new Set(userIds);
    const users = visibleUsers.filter(user => selected.has(Number(user.ID)));
    return users.length ? users : [...visibleUsers];
};
