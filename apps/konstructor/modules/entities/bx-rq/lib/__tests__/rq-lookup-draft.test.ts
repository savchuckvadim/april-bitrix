import { describe, expect, it } from 'vitest';
import { bxrqActions, bxrqReducer, type BXRQState } from '../../model/BxRqSlice';
import { CONTRACT_RQ_GROUP, RQ_TYPE, type RqRecord } from '../../model/types';

const record = (bx_id: number): RqRecord => ({
    bx_id,
    preset_id: 2,
    type: RQ_TYPE.ORGANIZATION,
    fields: [
        {
            type: 'string',
            name: 'inn',
            value: '',
            code: 'inn',
            isRequired: false,
            includes: [RQ_TYPE.ORGANIZATION],
            group: CONTRACT_RQ_GROUP.RQ,
            isActive: true,
            isDisable: false,
            order: 1,
        },
    ],
    address: { items: [], current: null },
    bank: { items: [], current: null, fields: [] },
});

const start = (): BXRQState => {
    const initial = bxrqReducer(undefined, { type: 'init' });
    const template = record(-1);
    return {
        ...initial,
        rqs: {
            [RQ_TYPE.ORGANIZATION]: { items: [], default: template },
            [RQ_TYPE.IP]: { items: [], default: { ...template, type: RQ_TYPE.IP } },
            [RQ_TYPE.FIZ]: { items: [], default: { ...template, type: RQ_TYPE.FIZ } },
            current: null,
        },
        current: { items: [template], item: template },
    };
};

const withAddress = (): BXRQState => {
    const opened = bxrqReducer(start(), bxrqActions.startNewRecord({ clientType: RQ_TYPE.ORGANIZATION }));
    return bxrqReducer(opened, bxrqActions.setLookupAddress({ value: { inn: '7707083893', values: { address_1: 'ул Вавилова, д 19' } } }));
};

describe('bxrq: адрес, найденный по ИНН', () => {
    it('ждёт в сторе, пока реквизит не сохранён', () => {
        expect(withAddress().creating.lookupAddress).toEqual({
            inn: '7707083893',
            values: { address_1: 'ул Вавилова, д 19' },
        });
    });

    it('отмена окна и сохранение реквизита снимают адрес', () => {
        expect(bxrqReducer(withAddress(), bxrqActions.cancelBaseCreating()).creating.lookupAddress).toBeNull();
        const saved = bxrqReducer(
            withAddress(),
            bxrqActions.saveBaseCreating({ item: record(77), clientType: RQ_TYPE.ORGANIZATION }),
        );
        expect(saved.creating.lookupAddress).toBeNull();
    });

    it('новое окно правки и новый черновик начинают без чужого адреса', () => {
        expect(
            bxrqReducer(withAddress(), bxrqActions.startNewRecord({ clientType: RQ_TYPE.ORGANIZATION })).creating
                .lookupAddress,
        ).toBeNull();
        expect(
            bxrqReducer(withAddress(), bxrqActions.initBaseCreating({ currentClientType: RQ_TYPE.ORGANIZATION }))
                .creating.lookupAddress,
        ).toBeNull();
    });

    it('черновик, ставший чужим после смены типа клиента, уносит адрес с собой', () => {
        const switched = bxrqReducer(
            withAddress(),
            bxrqActions.setCurrentRqItems({ clientType: RQ_TYPE.IP }),
        );
        expect(switched.creating.base).toBeNull();
        expect(switched.creating.lookupAddress).toBeNull();
    });

    it('ошибка сохранения не доживает до следующего окна', () => {
        const failed = bxrqReducer(withAddress(), bxrqActions.setError({ code: 'save', value: 'Сбой адреса' }));
        expect(failed.errors?.save).toBe('Сбой адреса');
        expect(bxrqReducer(failed, bxrqActions.cancelAddressCreating()).errors).toBeNull();
        expect(
            bxrqReducer(failed, bxrqActions.startNewRecord({ clientType: RQ_TYPE.ORGANIZATION })).errors,
        ).toBeNull();
    });
});
