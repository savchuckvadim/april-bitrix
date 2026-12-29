import { BXUser } from '@workspace/bx';
import { DepartmentModeStateItem } from '../type/department-type';

const MODE_STORAGE_KEY = 'event-sales:currentDepartmentMode';

/** Режим по должности пользователя: «ТМЦ» в WORK_POSITION → tmc (id=1). */
export const getModeIdByUser = (user: BXUser | null): number => {
    return user?.WORK_POSITION?.includes('ТМЦ') ? 1 : 0;
};

/**
 * Кому показывать переключатель ОП/ТМЦ: сотрудникам ТМЦ, руководителям и
 * суперпользователям. Раньше его видели все, и менеджер ОП отчитался в
 * режиме ТМЦ. Уже включённый режим виден всегда — иначе его не выключить.
 */
export const canSwitchDepartmentMode = (input: {
    user: BXUser | null;
    isTmc: boolean;
    isHead: boolean;
    isSuperUser: boolean;
}): boolean =>
    input.isTmc ||
    input.isHead ||
    input.isSuperUser ||
    getModeIdByUser(input.user) === 1;

export const saveDepartmentMode = (mode: DepartmentModeStateItem): void => {
    if (typeof window === 'undefined') return;
    try {
        localStorage.setItem(MODE_STORAGE_KEY, JSON.stringify(mode));
    } catch {
        // localStorage может быть недоступен в iframe с ограничениями
    }
};

export const getSavedDepartmentMode = (): DepartmentModeStateItem | null => {
    if (typeof window === 'undefined') return null;
    try {
        const raw = localStorage.getItem(MODE_STORAGE_KEY);
        return raw ? (JSON.parse(raw) as DepartmentModeStateItem) : null;
    } catch {
        return null;
    }
};
