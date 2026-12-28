import { describe, expect, it } from 'vitest';
import { addArmIds, hasArmIdSeparator } from '../arm-ids.util';

describe('список id комплектов', () => {
    it.each([
        ['один', '7001', ['7001']],
        ['через запятую и точку с запятой', '7001, 7002;7003', ['7001', '7002', '7003']],
        ['столбцом из таблицы', '7001\r\n7002\n', ['7001', '7002']],
        ['пробел внутри id остаётся', ' 4019-Юрист проф ', ['4019-Юрист проф']],
        ['пусто', '  ', []],
    ])('%s', (_label, text, expected) => {
        expect(addArmIds([], text)).toEqual(expected);
    });

    it('добавляется к уже введённым без повторов', () => {
        expect(addArmIds(['7001'], '7002, 7001')).toEqual(['7001', '7002']);
    });

    it('разделитель отличает список от одного значения', () => {
        expect(hasArmIdSeparator('7001,')).toBe(true);
        expect(hasArmIdSeparator('4019-Юрист проф')).toBe(false);
    });
});
