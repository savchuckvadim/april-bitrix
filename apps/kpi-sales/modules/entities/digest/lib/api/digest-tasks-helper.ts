import { customAxios } from '@workspace/nest-kpi-report-sales-api';
import type { DigestTasksListRequest, DigestTasksListResponse } from '../../model';

/** Путь ручки списка задач за числом дайджеста. */
export const DIGEST_TASKS_LIST_URL = '/api/kpi-report/digest/tasks';

/**
 * Задачи Битрикса за числом дайджеста (POST /api/kpi-report/digest/tasks).
 * Ручка новая и в orval ещё не попала — запрос идёт через тот же транспорт
 * `customAxios`, что и generated-клиент дайджеста: его перехватчик
 * прикладывает ключ сессии портала (`Authorization: Bearer …`) и на 401
 * один раз переоткрывает сессию — как у `kpi-report/digest/get` (обе ручки
 * под одной защитой сессии на бэке). После перегенерации клиента меняется
 * только этот метод.
 */
export class DigestTasksHelper {
    async list(dto: DigestTasksListRequest): Promise<DigestTasksListResponse> {
        return await customAxios<DigestTasksListResponse>({
            url: DIGEST_TASKS_LIST_URL,
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            data: dto,
        });
    }
}
