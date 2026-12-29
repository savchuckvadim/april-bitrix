import { describe, expect, it } from 'vitest';
import { EV_SERVICE_PLAN_CODE } from '@/modules/entities/EventPlan/type/event-plan-service-type';
import {
    COMMUNICATION_INITIATIVE,
    COMMUNICATION_TYPE,
} from '../../type/communications-type';
import {
    getTaskCommunication,
    getUsualCommunication,
} from '../communication-util';

describe('обычная связь для вида события', () => {
    it.each([
        ['без вида', undefined, 'call', 'outgoing'],
        ['обучение', EV_SERVICE_PLAN_CODE.LEARNING, 'call', 'outgoing'],
        ['ответ на обращение', EV_SERVICE_PLAN_CODE.COMMER, 'call', 'incoming'],
        ['сервисный сигнал', EV_SERVICE_PLAN_CODE.SS, 'signal', 'incoming'],
    ])('%s', (_name, eventType, type, initiative) => {
        expect(getUsualCommunication(eventType)).toEqual({ type, initiative });
    });
});

describe('связь для отчёта по задаче', () => {
    const task = {
        eventType: EV_SERVICE_PLAN_CODE.SS,
        initiative: COMMUNICATION_INITIATIVE.MANAGER,
        communicationType: COMMUNICATION_TYPE.EDO,
    };

    it('записанное в задаче важнее обычного', () => {
        expect(getTaskCommunication(task)).toEqual({
            type: 'edo',
            initiative: 'outgoing',
        });
    });

    it.each([
        ['в задаче записано не всё', { ...task, initiative: undefined }],
        ['в задаче нет средства', { ...task, communicationType: undefined }],
    ])('%s — берём обычное', (_name, incomplete) => {
        expect(getTaskCommunication(incomplete)).toEqual({
            type: 'signal',
            initiative: 'incoming',
        });
    });

    it('новая форма без задачи — менеджер звонит сам', () => {
        expect(getTaskCommunication(null)).toEqual({
            type: 'call',
            initiative: 'outgoing',
        });
    });
});
