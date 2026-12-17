import type { RootState } from '@/modules/app/model/store';
import {
    selectIsRealSuperUser,
    selectIsViewAs,
    selectRealUser,
} from '@/modules/app/model/selectors';
// Прямой путь, не барель сущности: нужна одна чистая функция.
import { resolveVisibility } from '@/modules/entities/department/lib/utils/visibility.util';
import type {
    ReadyPlansByUser,
    ReadyPlansStatusByUser,
} from './plans-by-day.types';
import { canSetCommonPlanNorm } from '../lib/plan-common-norm.util';
import { readyPlansEnsureDelay } from '../lib/ready-plans-ensure.util';
import { unknownReadyPlanIds } from '../lib/ready-plans-request.util';
import { readyPlansKey } from '../lib/ready-plans.util';

const NO_READY_PLANS: ReadyPlansByUser = {};
const NO_READY_PLANS_STATUS: ReadyPlansStatusByUser = {};

/**
 * Готовые планы периода, когда на портале планы по дням: сотрудник → код
 * → план. Записи сотрудника нет — план ещё неизвестен («загружаем» /
 * «планы не загрузились» — readyPlanGap), а не «не задан». Выключены —
 * undefined: потребители считают план по-старому из целей.
 */
export const selectPlansByDayFor = (
    state: RootState,
    from: string,
    to: string,
): ReadyPlansByUser | undefined =>
    state.plans.byDay
        ? (state.plans.readyPlans[readyPlansKey(from, to)] ?? NO_READY_PLANS)
        : undefined;

/**
 * Дозапросы готовых планов периода: сотрудник → идёт или упал (по ним
 * ячейка без плана пишет «загружаем» / «планы не загрузились», а не «план
 * не задан» — readyPlanGap). Планы по дням выключены — undefined.
 */
export const selectReadyPlansStatusFor = (
    state: RootState,
    from: string,
    to: string,
): ReadyPlansStatusByUser | undefined =>
    state.plans.byDay
        ? (state.plans.readyPlansStatus[readyPlansKey(from, to)] ??
          NO_READY_PLANS_STATUS)
        : undefined;

/**
 * requesterUserId ручек планов: Bitrix id РЕАЛЬНОГО пользователя сессии
 * строкой (не «Смотреть как…» — бэк сверяет его с ключом сессии). Нет
 * пользователя или id не число больше нуля — null: такой запрос не шлём.
 */
export const selectPlansRequesterUserId = (state: RootState): string | null => {
    const id = Number(selectRealUser(state)?.ID);
    return Number.isInteger(id) && id > 0 ? String(id) : null;
};

/** Версия норм: растёт после каждой успешной правки норм (календарь перечитывается). */
export const selectPlanNormsRevision = (state: RootState): number =>
    state.plans.planNormsRevision;

/**
 * Можно ли дозапросить готовые планы (ручка period): планы по дням
 * включены, портал и пользователь сессии известны, страница не публичная.
 * Пока нельзя — useEnsureReadyPlans ждёт, а не теряет дозапрос.
 */
export const selectCanEnsureReadyPlans = (state: RootState): boolean =>
    state.plans.byDay &&
    Boolean(state.app.domain) &&
    !state.app.isPublic &&
    selectPlansRequesterUserId(state) !== null;

/**
 * Пауза перед дозапросом готовых планов периода (readyPlansEnsureDelay):
 * считается KPI-отчёт этого же периода — null (ждём его ответа); период
 * отчёта — пауза; другой период — 0, сразу.
 */
export const selectReadyPlansEnsureDelay = (
    state: RootState,
    from: string,
    to: string,
): number | null =>
    readyPlansEnsureDelay(
        { from, to },
        {
            from: state.report.date.from,
            to: state.report.date.to,
            isLoading: state.report.isLoading,
        },
    );

/**
 * Сотрудники периода, о чьих готовых планах ничего не известно — ни
 * записи, ни статуса дозапроса (unknownReadyPlanIds), строкой «id,id»
 * (стабильно для useAppSelector). Планы по дням выключены — пусто.
 */
export const selectUnknownReadyPlansKey = (
    state: RootState,
    userIds: readonly number[],
    from: string,
    to: string,
): string => {
    if (!state.plans.byDay) return '';
    const key = readyPlansKey(from, to);
    return unknownReadyPlanIds(userIds, {
        known: state.plans.readyPlans[key] ?? NO_READY_PLANS,
        status: state.plans.readyPlansStatus[key] ?? NO_READY_PLANS_STATUS,
    }).join(',');
};

/**
 * Можно ли задать норму «для всех»: периметр — все сотрудники продаж
 * портала (суперпользователь, ЦУП, видимость «вся структура» или
 * руководитель всех отделов продаж) — как проверяет сервер.
 */
export const selectCanSetCommonPlanNorm = (state: RootState): boolean => {
    const { currentUser, departments } = state.department;
    return canSetCommonPlanNorm({
        isSuperUser: selectIsRealSuperUser(state) && !selectIsViewAs(state),
        headOf: currentUser?.headOf ?? null,
        visibility: resolveVisibility(currentUser),
        headOfDepartmentIds: (currentUser?.headOfDepartmentIds ?? []).map(
            Number,
        ),
        salesDepartmentIds: departments.map(item =>
            Number(item.department.ID),
        ),
    });
};
