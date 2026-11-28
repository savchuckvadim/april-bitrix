import { describe, expect, it } from 'vitest';
import type { ContactMultiValue } from '../../model';
import {
    blankMultiValue,
    diffMultiValues,
    filledCount,
    multiValuesForCreate,
    primaryValue,
    toMultiValues,
    withPrimaryValue,
} from '../multi-value.util';
import { normalizePhone } from '../contact-validate.util';

const phone = (id: string | null, value: string, type = 'WORK'): ContactMultiValue => ({
    id,
    value,
    type,
});

describe('toMultiValues', () => {
    it('читает ID записи и подтип, пустые значения отбрасывает', () => {
        const values = toMultiValues([
            { ID: 11, VALUE: '+79000000000', VALUE_TYPE: 'MOBILE' },
            { ID: '12', VALUE: '   ' },
            { VALUE: 'a@b.ru' },
        ]);
        expect(values).toEqual([
            { id: '11', value: '+79000000000', type: 'MOBILE' },
            { id: null, value: 'a@b.ru', type: '' },
        ]);
    });

    it('нет поля или не массив: пустой список', () => {
        expect(toMultiValues(undefined)).toEqual([]);
        expect(toMultiValues(null)).toEqual([]);
    });
});

describe('primaryValue / withPrimaryValue / filledCount', () => {
    it('значение первой записи', () => {
        expect(primaryValue([phone('1', '111'), phone('2', '222')])).toBe('111');
        expect(primaryValue([])).toBe('');
    });

    it('правка первой строки сохраняет её id и подтип, остальные не трогает', () => {
        const next = withPrimaryValue([phone('1', '111', 'MOBILE'), phone('2', '222')], '999');
        expect(next).toEqual([phone('1', '999', 'MOBILE'), phone('2', '222')]);
    });

    it('у контакта нет телефона, а значение есть: добавляется строка с подтипом по умолчанию', () => {
        expect(withPrimaryValue([], '555')).toEqual([{ id: null, value: '555', type: 'WORK' }]);
    });

    it('считает заполненные записи', () => {
        expect(filledCount([phone('1', '111'), blankMultiValue(), phone(null, '  ')])).toBe(1);
    });
});

describe('diffMultiValues', () => {
    const current = [phone('1', '+79000000001', 'MOBILE'), phone('2', '+79000000002')];

    it('ничего не изменилось: null, поле в запрос не идёт', () => {
        expect(diffMultiValues(current, current.map(item => ({ ...item })))).toBeNull();
    });

    it('новое значение у существующей записи уходит с ID: запись заменяется, копии рядом нет', () => {
        const next = [{ ...current[0]!, value: '+79990000000' }, current[1]!];
        expect(diffMultiValues(current, next)).toEqual([
            { ID: '1', VALUE: '+79990000000', VALUE_TYPE: 'MOBILE' },
        ]);
    });

    it('смена только подтипа уходит с ID и прежним значением без нормализации', () => {
        const next = [{ ...current[0]!, type: 'WORK' }, current[1]!];
        expect(diffMultiValues(current, next, { normalize: normalizePhone })).toEqual([
            { ID: '1', VALUE: '+79000000001', VALUE_TYPE: 'WORK' },
        ]);
    });

    it('новая запись без ID добавляется с подтипом', () => {
        const next = [...current, phone(null, '+79000000003', 'HOME')];
        expect(diffMultiValues(current, next)).toEqual([
            { VALUE: '+79000000003', VALUE_TYPE: 'HOME' },
        ]);
    });

    it('новая запись без подтипа получает подтип по умолчанию', () => {
        expect(diffMultiValues([], [phone(null, '+79000000003', '')])).toEqual([
            { VALUE: '+79000000003', VALUE_TYPE: 'WORK' },
        ]);
    });

    it('запись, пропавшая из списка, удаляется: ID и пустое значение', () => {
        expect(diffMultiValues(current, [current[0]!])).toEqual([{ ID: '2', VALUE: '' }]);
    });

    it('существующая запись с очищенным значением тоже удаляется', () => {
        const next = [current[0]!, { ...current[1]!, value: '  ' }];
        expect(diffMultiValues(current, next)).toEqual([{ ID: '2', VALUE: '' }]);
    });

    it('пустая новая строка игнорируется', () => {
        expect(diffMultiValues(current, [...current, blankMultiValue()])).toBeNull();
    });

    it('телефон нормализуется при правке и добавлении, но не при пропуске неизменённого', () => {
        const old = [phone('1', '8 (900) 000-00-01')];
        expect(diffMultiValues(old, old, { normalize: normalizePhone })).toBeNull();

        const edited = diffMultiValues(old, [phone('1', '+7 900 000-00-02')], {
            normalize: normalizePhone,
        });
        expect(edited).toEqual([{ ID: '1', VALUE: '+79000000002', VALUE_TYPE: 'WORK' }]);

        const added = diffMultiValues([], [phone(null, '8 900 111-22-33')], {
            normalize: normalizePhone,
        });
        expect(added).toEqual([{ VALUE: '89001112233', VALUE_TYPE: 'WORK' }]);
    });

    it('правка, удаление и добавление в одном запросе', () => {
        const next = [
            { ...current[0]!, value: '+79991111111' },
            phone(null, '+79992222222', 'HOME'),
        ];
        expect(diffMultiValues(current, next)).toEqual([
            { ID: '1', VALUE: '+79991111111', VALUE_TYPE: 'MOBILE' },
            { VALUE: '+79992222222', VALUE_TYPE: 'HOME' },
            { ID: '2', VALUE: '' },
        ]);
    });
});

describe('multiValuesForCreate', () => {
    it('берёт заполненные записи; телефон без разделителей, почта как есть', () => {
        expect(
            multiValuesForCreate([phone(null, '+7 (900) 000-00-00', 'MOBILE'), blankMultiValue()], 'phone'),
        ).toEqual([{ VALUE: '+79000000000', VALUE_TYPE: 'MOBILE' }]);
        expect(multiValuesForCreate([phone(null, ' a@b.ru ', '')], 'email')).toEqual([
            { VALUE: 'a@b.ru', VALUE_TYPE: 'WORK' },
        ]);
    });

    it('всё пусто: undefined, поле не отправляется', () => {
        expect(multiValuesForCreate([blankMultiValue()], 'phone')).toBeUndefined();
    });
});
