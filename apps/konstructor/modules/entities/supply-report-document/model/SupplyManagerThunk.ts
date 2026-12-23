import type { AppThunk } from '@/modules/app/model/store';
import { employeeNameOf, readEmployeeWithRetry, type EmployeeReadOptions } from '../../deal';
import { selectSupplyManagerId } from '../lib/build-supply-report-request';

/**
 * Имя сотрудника из поля компании «Менеджер ОП» (manager_op) для строки
 * «Менеджер» отчёта о поставке. Поле хранит ID: текущего пользователя и
 * прочитанного ответственного сделки берём из стора без запроса, другого
 * сотрудника читаем при формировании тем же общим чтением, что и подписанта
 * (итог по ID помнится на сессию, повторы после сбоя, общий предел ожидания;
 * на старте запросов нет). Поля нет, оно пустое или сотрудник не прочитался —
 * null: отчёт печатает значение поля, как раньше.
 */
export const resolveSupplyManagerName =
    (options?: EmployeeReadOptions): AppThunk<Promise<string | null>> =>
    async (_dispatch, getState) => {
        const state = getState();
        const managerId = selectSupplyManagerId(state);
        if (!managerId) return null;
        const { user, assignedUser } = state.app.bitrix;
        const known = [user, assignedUser].find(employee => Number(employee?.ID) === managerId);
        if (known) return employeeNameOf(known) || null;
        const read = await readEmployeeWithRetry(managerId, options);
        return read.kind === 'found' ? employeeNameOf(read.user) || null : null;
    };
