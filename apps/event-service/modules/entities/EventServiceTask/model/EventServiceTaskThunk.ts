import type { AppDispatch, AppGetState } from '@/modules/app/model/store';
import { Bitrix } from '@workspace/bitrix';
import type { BXTask } from '@workspace/bx';
import { setCurrentReportContact } from '@/modules/entities/EventContact/model/EventContactThunk';
import { EV_PLAN_SERVICE_PROP } from '@/modules/entities/EventPlan/type/event-plan-service-type';
import { getResultMenu } from '@/modules/widgets/EventItem';
import { EventItemResultType } from '@/modules/widgets/EventItem/model/EventItemSlice';
import { fetchTaskGroups } from '../api/task-groups-api';
import { toEventTasks } from '../lib/service-tasks';
import { getTaskGroups } from '../lib/task-groups';
import { eventServiceTaskActions } from './EventServiceTaskSlice';

type TaskFilter = Parameters<
    ReturnType<typeof Bitrix.getService>['task']['getList']
>[0];

/** Этот сотрудник видит задачи компании всех менеджеров, включая закрытые. */
const ALL_TASKS_USER_ID = 187;
const COMPLETED_STATUS = 5;

const TASK_SELECT = [
    'ID',
    'UF_CRM_TASK',
    'TITLE',
    'DATE_START',
    'CREATED_DATE',
    'CHANGED_DATE',
    'CLOSED_DATE',
    'DESCRIPTION',
    'DEADLINE',
    'PRIORITY',
    'MARK',
    'GROUP_ID',
    'CREATED_BY',
    'STATUS_CHANGED_BY',
    'REAL_STATUS',
    'STATUS',
    'STAGE_ID',
    'RESPONSIBLE_ID',
];

/** Группы отдела с бэка. Не ответил вовремя — работаем с прежними номерами. */
export const loadTaskGroups =
    (domain: string) => async (dispatch: AppDispatch) => {
        try {
            const groups = await fetchTaskGroups(domain);
            dispatch(eventServiceTaskActions.setReportedGroups(groups));
        } catch (error) {
            console.warn('Группы задач не пришли, берём прежние номера', error);
        }
    };

const setTasks =
    (tasks: BXTask[]) => (dispatch: AppDispatch, getState: AppGetState) => {
        const state = getState();
        const eventTasks = toEventTasks(
            tasks,
            state.eventPlanService[EV_PLAN_SERVICE_PROP.TYPE].items,
            getTaskGroups(state).signals,
        );
        dispatch(
            eventServiceTaskActions.setFetchedTasks({ tasks: eventTasks }),
        );
        return eventTasks;
    };

/** Открыли из задачи: в списке только она. */
export const openTask = (task: BXTask) => (dispatch: AppDispatch) => {
    const [eventTask] = dispatch(setTasks([task]));
    dispatch(setCurrentReportContact(eventTask));
};

/** Незакрытые задачи сотрудника по компании; нет ни одной — сразу новая. */
export const loadCompanyTasks =
    (companyId: number, userId: number) =>
    async (dispatch: AppDispatch, getState: AppGetState) => {
        const { calls, signals } = getTaskGroups(getState());
        // Битрикс принимает список групп, а тип фильтра в пакете — только одну.
        const filter: Record<string, number | number[] | string[]> = {
            GROUP_ID: [...new Set([calls, ...signals])],
            UF_CRM_TASK: [`CO_${companyId}`],
        };
        if (userId !== ALL_TASKS_USER_ID) {
            filter.RESPONSIBLE_ID = userId;
            filter['!=STATUS'] = COMPLETED_STATUS;
        }

        const response = await Bitrix.getService().task.getList(
            filter as TaskFilter,
            TASK_SELECT,
        );
        const tasks = (response?.result?.tasks ?? []) as unknown as BXTask[];

        dispatch(setTasks(tasks));
        if (!tasks.length) {
            dispatch(getResultMenu(EventItemResultType.NEW, null));
        }
    };
