import type { RootState } from '@/modules/app/model/store';
import {
    selectIsRealSuperUser,
    selectIsViewAs,
    selectRealUser,
} from '@/modules/app/model/selectors';
// Прямой путь, не барель сущности: нужна одна чистая функция.
import { resolveVisibility } from '@/modules/entities/department/lib/utils/visibility.util';
import type { ReadyPlansByUser } from './plans-by-day.types';
import { canSetCommonPlanNorm } from '../lib/plan-common-norm.util';
import { readyPlansKey } from '../lib/ready-plans.util';

const NO_READY_PLANS: ReadyPlansByUser = {};

/**
 * Готовые планы периода, когда на портале планы по дням: сотрудник → код
 * → план (ещё не пришли — пусто, план «не задан»). Выключены — undefined:
 * потребители считают план по-старому из целей.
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
 * requesterUserId ручек планов: Bitrix id РЕАЛЬНОГО пользователя сессии
 * строкой (не «Смотреть как…» — бэк сверяет его с ключом сессии). Нет
 * пользователя или id не число больше нуля — null: такой запрос не шлём.
 */
export const selectPlansRequesterUserId = (state: RootState): string | null => {
    const id = Number(selectRealUser(state)?.ID);
    return Number.isInteger(id) && id > 0 ? String(id) : null;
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
