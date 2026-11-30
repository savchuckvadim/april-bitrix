import { describe, expect, it } from 'vitest';
import { CONTRACT_RQ_GROUP, RQ_TYPE, type RqBundle, type RqRecord } from '../../model/types';
import { collectOtherRqInns, getRqInn } from '../rq-inn.util';

const record = (bx_id: number, inn: string, type: RQ_TYPE = RQ_TYPE.ORGANIZATION): RqRecord => ({
    bx_id,
    preset_id: 2,
    type,
    fields: [
        {
            type: 'string',
            name: 'ИНН',
            value: inn,
            code: 'inn',
            isRequired: false,
            includes: [type],
            group: CONTRACT_RQ_GROUP.RQ,
            isActive: true,
            isDisable: false,
            order: 1,
        },
    ],
    address: { items: [], current: null },
    bank: { items: [], current: null, fields: [] },
});

describe('getRqInn', () => {
    it('ИНН сохранённого реквизита без пробелов', () => {
        expect(getRqInn(record(5, ' 7707083893 '))).toBe('7707083893');
    });

    it('шаблон, пустой ИНН и отсутствие реквизита дают null', () => {
        expect(getRqInn(record(-1, '7707083893'))).toBeNull();
        expect(getRqInn(record(5, '  '))).toBeNull();
        expect(getRqInn(null)).toBeNull();
    });
});

describe('collectOtherRqInns', () => {
    const ORG_A = record(1, '7707083893');
    const ORG_B = record(2, '5001007329');
    const FIZ = record(3, '500100732259', RQ_TYPE.FIZ);
    const template = (type: RQ_TYPE) => record(-1, '', type);

    const bundle = {
        [RQ_TYPE.ORGANIZATION]: { items: [ORG_A, ORG_B], default: template(RQ_TYPE.ORGANIZATION) },
        [RQ_TYPE.IP]: { items: [template(RQ_TYPE.IP)], default: template(RQ_TYPE.IP) },
        [RQ_TYPE.FIZ]: { items: [FIZ], default: template(RQ_TYPE.FIZ) },
        current: null,
    } as unknown as RqBundle;

    it('ИНН всех сохранённых реквизитов, кроме текущего', () => {
        expect(collectOtherRqInns(bundle, ORG_A)).toEqual(['5001007329', '500100732259']);
    });

    it('текущий — шаблон нового типа: остальные реквизиты все чужие', () => {
        expect(collectOtherRqInns(bundle, template(RQ_TYPE.IP))).toEqual([
            '7707083893',
            '5001007329',
            '500100732259',
        ]);
    });

    it('одинаковый ИНН у двух реквизитов (филиалы) в списке один раз', () => {
        const twins = {
            ...bundle,
            [RQ_TYPE.ORGANIZATION]: {
                items: [ORG_A, record(4, '7707083893')],
                default: template(RQ_TYPE.ORGANIZATION),
            },
        } as unknown as RqBundle;
        expect(collectOtherRqInns(twins, FIZ)).toEqual(['7707083893']);
    });

    it('реквизиты не загружены — пусто', () => {
        expect(collectOtherRqInns(null, null)).toEqual([]);
    });
});
