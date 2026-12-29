import { PayloadAction, createSlice } from '@reduxjs/toolkit';

/** Какой отчёт открыт; значение уходит в отчёт как `resultStatus`. */
export enum EventItemResultType {
    RESULT = 'result',
    NORESULT = 'noresult',
    EXPIRED = 'expired',
    NEW = 'new',
}

export interface EventItemState {
    isActive: boolean;
    type: EventItemResultType | null;
}

const initialState: EventItemState = { isActive: false, type: null };

const eventItemSlice = createSlice({
    name: 'eventItem',
    initialState,
    reducers: {
        setEventItemMenuStatus: (
            state: EventItemState,
            action: PayloadAction<{
                status: boolean;
                menuType: EventItemResultType | null;
            }>,
        ) => {
            const { status, menuType } = action.payload;
            state.isActive = status;
            state.type = status ? menuType : null;
        },
    },
});

export const eventItemReducer = eventItemSlice.reducer;
export const eventItemActions = eventItemSlice.actions;
