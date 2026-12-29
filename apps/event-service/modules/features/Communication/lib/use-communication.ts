import { useMemo } from 'react';
import { useAppDispatch, useAppSelector } from '@/modules/app/lib/hooks/redux';
import type { EV_TARGET } from '@/modules/processes/event/types/ev-process-type';
import { eventCommunicationActions } from '../model/EventCommunicationSlice';
import { EV_COMMUNICATION_STATE_PARTS } from '../type/communications-type';
import {
    toCommunicationOptions,
    toInitiativeOptions,
} from './communication-options';

/** Инициатива и средство связи: варианты и выбор для отчёта или плана. */
export const useCommunication = (target: EV_TARGET) => {
    const dispatch = useAppDispatch();
    const initiative = useAppSelector(
        state =>
            state.eventCommunication[EV_COMMUNICATION_STATE_PARTS.INITIATIVE],
    );
    const channel = useAppSelector(
        state => state.eventCommunication[EV_COMMUNICATION_STATE_PARTS.TYPE],
    );

    const initiativeOptions = useMemo(
        () => toInitiativeOptions(initiative.items),
        [initiative.items],
    );
    const channelOptions = useMemo(
        () => toCommunicationOptions(channel.items),
        [channel.items],
    );

    const setValue = (type: EV_COMMUNICATION_STATE_PARTS) => (code: string) =>
        dispatch(eventCommunicationActions.setValue({ type, target, code }));

    return {
        /** Событие не состоялось — значения очищены, спрашивать не о чем. */
        isShown: Boolean(initiative.current[target] && channel.current[target]),
        initiative: initiative.current[target]?.code,
        initiativeOptions,
        setInitiative: setValue(EV_COMMUNICATION_STATE_PARTS.INITIATIVE),
        channel: channel.current[target]?.code,
        channelOptions,
        setChannel: setValue(EV_COMMUNICATION_STATE_PARTS.TYPE),
    };
};
