import { describe, expect, it } from 'vitest';
import { EV_TARGET } from '@/modules/processes/event/types/ev-process-type';
import {
    COMMUNICATION_INITIATIVE,
    COMMUNICATION_TYPE,
    EV_COMMUNICATION_STATE_PARTS,
} from '../../type/communications-type';
import {
    eventCommunicationActions,
    eventCommunicationReducer,
    type EventCommunicationState,
} from '../EventCommunicationSlice';

const { TYPE, INITIATIVE } = EV_COMMUNICATION_STATE_PARTS;
const { setValue } = eventCommunicationActions;

const apply = (
    ...actions: Parameters<typeof eventCommunicationReducer>[1][]
): EventCommunicationState =>
    [{ type: 'init' }, ...actions].reduce(
        eventCommunicationReducer,
        undefined as EventCommunicationState | undefined,
    );

describe('setValue: значение ставится сразу', () => {
    it('в отчёт уходит выбранное значение целиком', () => {
        const picked = apply(
            setValue({
                type: TYPE,
                target: EV_TARGET.REPORT,
                code: COMMUNICATION_TYPE.EDO,
            }),
        );

        expect(picked[TYPE].current.report).toEqual({
            id: 1,
            code: 'edo',
            name: 'ЭДО',
        });
    });

    it('план не меняется вместе с отчётом', () => {
        const state = apply(
            setValue({
                type: INITIATIVE,
                target: EV_TARGET.PLAN,
                code: COMMUNICATION_INITIATIVE.MANAGER,
            }),
            setValue({
                type: INITIATIVE,
                target: EV_TARGET.REPORT,
                code: COMMUNICATION_INITIATIVE.CLIENT,
            }),
        );

        expect(state[INITIATIVE].current.plan.code).toBe('outgoing');
        expect(state[INITIATIVE].current.report.code).toBe('incoming');
    });

    it('незнакомый код прежнее значение не стирает', () => {
        const chosen = setValue({
            type: TYPE,
            target: EV_TARGET.PLAN,
            code: COMMUNICATION_TYPE.CALL,
        });
        const unknown = setValue({
            type: TYPE,
            target: EV_TARGET.PLAN,
            code: 'pigeon',
        });

        expect(apply(chosen, unknown)).toEqual(apply(chosen));
    });
});
