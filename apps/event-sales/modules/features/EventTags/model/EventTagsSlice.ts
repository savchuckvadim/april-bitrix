import {
    createSlice,
    type ActionCreatorWithPayload,
    type ActionCreatorWithoutPayload,
    type PayloadAction,
    type Reducer,
} from '@reduxjs/toolkit';

export interface EventTagsState {
    /**
     * Чья форма отчёта (дело и клиент), к которой относятся отметки; другая
     * форма — отметки не действуют, и работает предзаполнение.
     */
    eventKey: string | null;
    /** Ручные отметки менеджера: код признака → отмечен. */
    overrides: Record<string, boolean>;
}

const initialState: EventTagsState = { eventKey: null, overrides: {} };

export interface SetEventTagPayload {
    eventKey: string;
    code: string;
    checked: boolean;
}

/**
 * Признаки события в форме отчёта (блок «Признаки»): хранятся только
 * ручные отметки — остальное считается по каталогу портала и
 * предзаполнению из компании (lib/event-tags-options).
 */
const eventTagsSlice = createSlice({
    name: 'eventTags',
    initialState,
    reducers: {
        setTag(state, action: PayloadAction<SetEventTagPayload>) {
            const { eventKey, code, checked } = action.payload;
            if (state.eventKey !== eventKey) {
                state.eventKey = eventKey;
                state.overrides = {};
            }
            state.overrides[code] = checked;
        },
        reset: () => initialState,
    },
});

/* Экспорты аннотированы явно — TS2742 (immer из pnpm-пути). */
export const eventTagsActions: {
    setTag: ActionCreatorWithPayload<SetEventTagPayload, 'eventTags/setTag'>;
    reset: ActionCreatorWithoutPayload<'eventTags/reset'>;
} = eventTagsSlice.actions;

export const eventTagsReducer: Reducer<EventTagsState> = eventTagsSlice.reducer;
