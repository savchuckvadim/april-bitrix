import { describe, expect, it } from 'vitest';
import { isForeignInn, resolveCurrentInn } from '../resolve-current-inn.util';

describe('resolveCurrentInn', () => {
    it('ИНН текущего реквизита ведёт, даже когда в компании записан другой', () => {
        expect(
            resolveCurrentInn({
                requisiteInn: ' 5001007329 ',
                companyInn: '7707083893',
                canRecord: true,
            }),
        ).toEqual({ value: '5001007329', source: 'requisite' });
    });

    it('реквизита или его ИНН нет — ИНН компании', () => {
        expect(
            resolveCurrentInn({ requisiteInn: null, companyInn: '7707083893', canRecord: true }),
        ).toEqual({ value: '7707083893', source: 'company' });
        expect(
            resolveCurrentInn({ requisiteInn: '  ', companyInn: '7707083893', canRecord: true }),
        ).toEqual({ value: '7707083893', source: 'company' });
    });

    it('ИНН компании остался от другого реквизита: текущим он не считается', () => {
        expect(
            resolveCurrentInn({
                requisiteInn: null,
                companyInn: '7707083893',
                otherRequisiteInns: ['7707083893', '5001007329'],
                canRecord: true,
            }),
        ).toEqual({ value: null, source: null });
    });

    it('ИНН компании, которого нет ни в одном реквизите, остаётся запасным', () => {
        expect(
            resolveCurrentInn({
                requisiteInn: null,
                companyInn: '500100732259',
                otherRequisiteInns: ['7707083893'],
                canRecord: true,
            }),
        ).toEqual({ value: '500100732259', source: 'company' });
    });

    it('нигде нет: с компанией — «не заполнен», без компании шапка молчит', () => {
        expect(
            resolveCurrentInn({ requisiteInn: null, companyInn: null, canRecord: true }),
        ).toEqual({ value: null, source: null });
        expect(
            resolveCurrentInn({ requisiteInn: null, companyInn: null, canRecord: false }),
        ).toEqual({ value: undefined, source: null });
    });
});

describe('isForeignInn', () => {
    it('сравнивает по цифрам: пробелы и разделители не мешают', () => {
        expect(isForeignInn(' 7707 083893 ', ['7707083893'])).toBe(true);
        expect(isForeignInn('7707083893', ['5001007329'])).toBe(false);
    });

    it('пустой ИНН и пустой список чужим не делают', () => {
        expect(isForeignInn('', ['7707083893'])).toBe(false);
        expect(isForeignInn(null, ['7707083893'])).toBe(false);
        expect(isForeignInn('7707083893')).toBe(false);
    });
});
