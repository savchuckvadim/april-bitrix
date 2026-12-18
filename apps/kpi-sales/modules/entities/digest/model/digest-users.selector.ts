import type { BXUser } from '@workspace/bx';
import type { RootState } from '@/modules/app/model/store';

/**
 * Сотрудники дайджеста — как у остальных вкладок: выбранные в фильтре,
 * без выбора — весь видимый периметр.
 */
export const selectDigestUsers = (state: RootState): BXUser[] =>
    state.department.current.length
        ? state.department.current
        : state.department.items;
