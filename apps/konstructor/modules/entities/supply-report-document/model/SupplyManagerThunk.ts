import type { AppThunk } from '@/modules/app/model/store';
import { readAssigneeWithRetry, type AssigneeRetryOptions } from '../../deal';
import { managerFromBxUser } from '../../offer-document';
import { selectSupplyManagerId } from '../lib/build-supply-report-request';

/**
 * Имя сотрудника из поля компании «Менеджер ОП» (manager_op) для строки
 * «Менеджер» отчёта о поставке. Поле хранит ID: текущего пользователя и
 * прочитанного ответственного сделки берём из стора без запроса, другого
 * сотрудника читаем при формировании тем же общим чтением с повторами, что и
 * подписанта (на старте запросов нет). Поля нет, оно пустое или сотрудник не
 * прочитался — null: отчёт печатает значение поля, как раньше.
 */
export const resolveSupplyManagerName =
    (options?: AssigneeRetryOptions): AppThunk<Promise<string | null>> =>
    async (_dispatch, getState) => {
        const state = getState();
        const managerId = selectSupplyManagerId(state);
        if (!managerId) return null;
        const { user, assignedUser } = state.app.bitrix;
        const known = [user, assignedUser].find(employee => Number(employee?.ID) === managerId);
        const employee = known ?? (await readAssigneeWithRetry(managerId, options));
        return managerFromBxUser(employee).name || null;
    };
