import { PayloadAction, createSlice } from '@reduxjs/toolkit';
import { BX_TASK_MARK } from '@workspace/bx/src/type/bitrix-type';
import { EventTask } from '../types/event-task-type';

export interface EventTaskState {
    /** Задача, по которой менеджер сейчас отчитывается; для нового звонка — null. */
    current: EventTask | null;
}

const initialState: EventTaskState = { current: null };

const eventTaskSlice = createSlice({
    name: 'eventTask',
    initialState,
    reducers: {
        setCurrentTask: (
            state: EventTaskState,
            action: PayloadAction<{ task: EventTask | null }>,
        ) => {
            state.current = action.payload.task;
        },
        updateTaskMark: (
            state: EventTaskState,
            action: PayloadAction<{ id: number; mark: BX_TASK_MARK | null }>,
        ) => {
            const { id, mark } = action.payload;
            if (state.current && Number(state.current.id) === Number(id)) {
                state.current.mark = mark;
            }
        },
    },
});

export const eventTaskReducer = eventTaskSlice.reducer;
export const eventTaskActions = eventTaskSlice.actions;
