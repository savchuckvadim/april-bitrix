import { describe, expect, it } from 'vitest';
import {
    COMMUNICATION_INITIATIVE,
    COMMUNICATION_INITIATIVE_NAMES,
    COMMUNICATION_TYPE,
    COMMUNICATION_TYPE_NAME,
    EV_COMMUNICATION_STATE_PARTS,
} from '../../type/communications-type';
import {
    toCommunicationOptions,
    toInitiativeOptions,
} from '../communication-options';
import { fillCommunicationItems } from '../communication-util';

describe('варианты инициативы и средства', () => {
    it('«Исходящий» первым, с большой буквы; сами значения целы', () => {
        const items = fillCommunicationItems<COMMUNICATION_INITIATIVE>(
            EV_COMMUNICATION_STATE_PARTS.INITIATIVE,
            COMMUNICATION_INITIATIVE,
            COMMUNICATION_INITIATIVE_NAMES,
        );

        expect(toInitiativeOptions(items)).toEqual([
            { value: 'outgoing', label: 'Исходящий' },
            { value: 'incoming', label: 'Входящий' },
        ]);
        expect(items.map(item => item.code)).toEqual(['incoming', 'outgoing']);
    });

    it('средства — все пять в прежнем порядке', () => {
        const items = fillCommunicationItems<COMMUNICATION_TYPE>(
            EV_COMMUNICATION_STATE_PARTS.TYPE,
            COMMUNICATION_TYPE,
            COMMUNICATION_TYPE_NAME,
        );

        expect(toCommunicationOptions(items).map(item => item.label)).toEqual([
            'Выезд',
            'ЭДО',
            'Электронная почта',
            'Сервисный сигнал',
            'Телефон',
        ]);
    });
});
