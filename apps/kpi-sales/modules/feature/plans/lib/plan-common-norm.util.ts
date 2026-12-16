import type {
    DepartmentHeadType,
    VisibilityLevel,
} from '@/modules/entities/department/model';

/**
 * Норму «для всех» сервер принимает только у того, чей периметр — все
 * сотрудники продаж портала (бэк: plans/domain/plan-perimeter.util,
 * `allSales`): суперпользователь April, ЦУП, видимость «вся структура»
 * или руководитель всех отделов продаж. Остальным такая норма — 403, и
 * экран её не предлагает. Чистая функция.
 */

export interface PlanCommonNormRole {
    /** Суперпользователь April — реальный, не «Смотреть как…». */
    isSuperUser: boolean;
    headOf: DepartmentHeadType | null;
    visibility: VisibilityLevel;
    /** Отделы, которыми руководит (Bitrix id). */
    headOfDepartmentIds: readonly number[];
    /** Отделы продаж портала (Bitrix id). */
    salesDepartmentIds: readonly number[];
}

const HEAD_OF_ALL_SALES: DepartmentHeadType = 'cup';
const VISIBILITY_ALL: VisibilityLevel = 'all';

export const canSetCommonPlanNorm = (role: PlanCommonNormRole): boolean => {
    if (role.isSuperUser) return true;
    if (role.headOf === HEAD_OF_ALL_SALES) return true;
    if (role.visibility === VISIBILITY_ALL) return true;
    // Структура не загружена — «все отделы» не проверить: не предлагаем
    if (!role.salesDepartmentIds.length) return false;
    const headed = new Set(role.headOfDepartmentIds);
    return role.salesDepartmentIds.every(id => headed.has(id));
};
