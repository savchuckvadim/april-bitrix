import { PayloadAction, createSlice } from '@reduxjs/toolkit';
import { EV_TARGET } from '@/modules/processes/event/types/ev-process-type';
import { fillCommunicationItems } from '../lib/communication-util';
import {
    COMMUNICATION_INITIATIVE,
    COMMUNICATION_INITIATIVE_NAMES,
    COMMUNICATION_TYPE,
    COMMUNICATION_TYPE_NAME,
    EV_COMMUNICATION_STATE_PARTS,
    type CommunicationCode,
    type CommunicationCodes,
    type CommunicationItem,
} from '../type/communications-type';

interface CommunicationPart<T extends CommunicationCode> {
    items: CommunicationItem<T>[];
    /** Событие не состоялось — здесь пусто: спрашивать не о чем. */
    current: Record<EV_TARGET, CommunicationItem<T> | null>;
}

export interface EventCommunicationState {
    [EV_COMMUNICATION_STATE_PARTS.TYPE]: CommunicationPart<COMMUNICATION_TYPE>;
    [EV_COMMUNICATION_STATE_PARTS.INITIATIVE]: CommunicationPart<COMMUNICATION_INITIATIVE>;
}

const nothingChosen = (): Record<EV_TARGET, null> => ({
    [EV_TARGET.PLAN]: null,
    [EV_TARGET.REPORT]: null,
});

const initialState: EventCommunicationState = {
    type: {
        items: fillCommunicationItems(
            COMMUNICATION_TYPE,
            COMMUNICATION_TYPE_NAME,
        ),
        current: nothingChosen(),
    },
    initiative: {
        items: fillCommunicationItems(
            COMMUNICATION_INITIATIVE,
            COMMUNICATION_INITIATIVE_NAMES,
        ),
        current: nothingChosen(),
    },
};

const findItem = <T extends CommunicationCode>(
    { items }: CommunicationPart<T>,
    code: T,
): CommunicationItem<T> | null =>
    items.find(item => item.code === code) ?? null;

const eventCommunicationSlice = createSlice({
    name: 'eventCommunicationSlice',
    initialState,
    reducers: {
        /** Поставить средство и инициативу сразу: для отчёта или для плана. */
        setCommunication: (
            state: EventCommunicationState,
            action: PayloadAction<CommunicationCodes & { target: EV_TARGET }>,
        ) => {
            const { target, type, initiative } = action.payload;
            state.type.current[target] = findItem(state.type, type);
            state.initiative.current[target] = findItem(
                state.initiative,
                initiative,
            );
        },

        /** Выбрали одно значение в поле; незнакомый код ничего не меняет. */
        setValue: (
            state: EventCommunicationState,
            action: PayloadAction<{
                type: EV_COMMUNICATION_STATE_PARTS;
                target: EV_TARGET;
                code: string;
            }>,
        ) => {
            const { type, target, code } = action.payload;
            const item = state[type].items.find(item => item.code === code);
            if (item) state[type].current[target] = item;
        },

        clean: (state: EventCommunicationState) => {
            state.type.current = nothingChosen();
            state.initiative.current = nothingChosen();
        },
    },
});

export const eventCommunicationReducer = eventCommunicationSlice.reducer;
export const eventCommunicationActions = eventCommunicationSlice.actions;
