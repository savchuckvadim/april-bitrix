import { customAxios } from '@workspace/nest-event-service-api';

/** Рабочие группы отдела сервиса на портале. */
export interface TaskGroups {
    /** Группа звонков; `null` — на портале не настроена. */
    calls: number | null;
    /** Группы сервисных сигналов: их может быть несколько. */
    signals: number[];
}

/** Дольше список задач группы не ждёт. */
const TASK_GROUPS_TIMEOUT_MS = 1500;

export const fetchTaskGroups = (domain: string): Promise<TaskGroups> =>
    customAxios<TaskGroups>({
        url: '/api/event-service/task-groups',
        method: 'GET',
        params: { domain },
        timeout: TASK_GROUPS_TIMEOUT_MS,
    });
