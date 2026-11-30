import { describe, expect, it } from 'vitest';
import { CONTRACT_RQ_GROUP, RQ_TYPE, type RqItem } from '../../model/types';
import { checkRqInn, rqFieldNotes, rqInnError } from '../rq-inn-check.util';

const ORG_INN = '7707083893';
const PERSON_INN = '500100732259';

const field = (code: string, value: string): RqItem => ({
    type: 'string',
    name: code,
    value,
    code,
    isRequired: false,
    includes: [RQ_TYPE.ORGANIZATION],
    group: CONTRACT_RQ_GROUP.RQ,
    isActive: true,
    isDisable: false,
    order: 1,
});

describe('checkRqInn', () => {
    it('пустое значение не проверяется', () => {
        expect(checkRqInn('', RQ_TYPE.ORGANIZATION)).toBeNull();
        expect(checkRqInn('   ', RQ_TYPE.IP)).toBeNull();
    });

    it('верный ИНН под тип реквизита сходится', () => {
        expect(checkRqInn(ORG_INN, RQ_TYPE.ORGANIZATION)?.tone).toBe('ok');
        expect(checkRqInn(ORG_INN, RQ_TYPE.BUDGET)?.tone).toBe('ok');
        expect(checkRqInn(PERSON_INN, RQ_TYPE.IP)?.tone).toBe('ok');
        expect(checkRqInn(` ${PERSON_INN} `, RQ_TYPE.FIZ)?.tone).toBe('ok');
    });

    it('ошибка в цифре видна сразу, как только цифр хватает', () => {
        expect(checkRqInn('7707083894', RQ_TYPE.ORGANIZATION)).toEqual({
            tone: 'error',
            text: 'ИНН не сходится по контрольной сумме: проверьте цифры',
        });
    });

    it('пока цифр меньше нужного, ввод ещё идёт', () => {
        expect(checkRqInn('770708', RQ_TYPE.ORGANIZATION)).toEqual({
            tone: 'pending',
            text: 'Введено цифр: 6 из 10',
        });
        expect(checkRqInn(ORG_INN, RQ_TYPE.IP)).toEqual({ tone: 'pending', text: 'Введено цифр: 10 из 12' });
    });

    it('лишние цифры и посторонние знаки — ошибка', () => {
        expect(checkRqInn(PERSON_INN, RQ_TYPE.ORGANIZATION)).toEqual({
            tone: 'error',
            text: 'В ИНН организации 10 цифр, введено 12',
        });
        expect(checkRqInn('77070-83893', RQ_TYPE.ORGANIZATION)?.text).toBe('В ИНН бывают только цифры');
    });

    it('без типа реквизита годится и 10, и 12 цифр', () => {
        expect(checkRqInn(ORG_INN, undefined)?.tone).toBe('ok');
        expect(checkRqInn(PERSON_INN, null)?.tone).toBe('ok');
        expect(checkRqInn('77070838931', undefined)?.tone).toBe('pending');
        expect(checkRqInn('7707083893100', undefined)?.text).toBe('В ИНН 10 или 12 цифр, введено 13');
    });
});

describe('rqInnError', () => {
    it('пустой и верный ИНН сохранить можно', () => {
        expect(rqInnError('', RQ_TYPE.ORGANIZATION)).toBeNull();
        expect(rqInnError(ORG_INN, RQ_TYPE.ORGANIZATION)).toBeNull();
    });

    it('недостача цифр при сохранении — ошибка', () => {
        expect(rqInnError('770708', RQ_TYPE.ORGANIZATION)).toBe('В ИНН организации 10 цифр, записано 6');
        expect(rqInnError(ORG_INN, RQ_TYPE.FIZ)).toBe('В ИНН физлица 12 цифр, записано 10');
    });

    it('контрольная сумма', () => {
        expect(rqInnError('7707083894', RQ_TYPE.ORGANIZATION)).toBe(
            'ИНН не сходится по контрольной сумме: проверьте цифры',
        );
    });
});

describe('rqFieldNotes', () => {
    it('замечание только к ИНН с ошибкой', () => {
        expect(rqFieldNotes([field('inn', '7707083894'), field('kpp', '1')], RQ_TYPE.ORGANIZATION)).toEqual({
            inn: 'ИНН не сходится по контрольной сумме: проверьте цифры',
        });
        expect(rqFieldNotes([field('inn', ORG_INN)], RQ_TYPE.ORGANIZATION)).toEqual({});
        expect(rqFieldNotes([field('inn', '')], RQ_TYPE.ORGANIZATION)).toEqual({});
        expect(rqFieldNotes([], RQ_TYPE.ORGANIZATION)).toEqual({});
    });
});
