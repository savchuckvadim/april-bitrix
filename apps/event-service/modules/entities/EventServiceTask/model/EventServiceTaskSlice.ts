import { PayloadAction, createSlice } from '@reduxjs/toolkit';
import { BX_TASK_MARK } from '@workspace/bx/src/type/bitrix-type';
import type { TaskGroups } from '../api/task-groups-api';
import { EventTask } from '@/modules/entities/EventTask/types/event-task-type';

export interface EventServiceTaskState {
    tasks: EventTask[] | null;
    isFetched: boolean;
    isMarkLoading: boolean;
    /** Группы, как их назвал бэк; `null` — ещё не ответил. */
    reportedGroups: TaskGroups | null;
}

const initialState: EventServiceTaskState = {
    tasks: null,
    isFetched: false,
    isMarkLoading: false,
    reportedGroups: null,
};

const eventServiceTaskSlice = createSlice({
    name: 'eventServiceTask',
    initialState,
    reducers: {
        setFetchedTasks: (
            state: EventServiceTaskState,
            action: PayloadAction<{ tasks: EventTask[] | null }>,
        ) => {
            state.tasks = action.payload.tasks;
            state.isFetched = true;
        },
        setReportedGroups: (
            state: EventServiceTaskState,
            action: PayloadAction<TaskGroups>,
        ) => {
            state.reportedGroups = action.payload;
        },
        setIsMarkLoading: (
            state: EventServiceTaskState,
            action: PayloadAction<{ isMarkLoading: boolean }>,
        ) => {
            state.isMarkLoading = action.payload.isMarkLoading;
        },
        updateTaskMark: (
            state: EventServiceTaskState,
            action: PayloadAction<{ id: number; mark: BX_TASK_MARK | null }>,
        ) => {
            const { id, mark } = action.payload;
            const task = state.tasks?.find(
                item => Number(item.id) === Number(id),
            );
            if (task) task.mark = mark;
        },
        setCleanTasks: (state: EventServiceTaskState) => {
            state.tasks = null;
            state.isFetched = false;
        },
    },
});

export const eventServiceTaskReducer = eventServiceTaskSlice.reducer;
export const eventServiceTaskActions = eventServiceTaskSlice.actions;
