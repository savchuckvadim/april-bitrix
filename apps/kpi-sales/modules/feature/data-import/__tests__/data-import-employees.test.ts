import { describe, expect, it } from 'vitest';
import type { BXUser } from '@workspace/bx';
import { dataImportEmployees } from '../lib/data-import-employees';

const user = (id: number, last: string, name: string): BXUser =>
    ({ ID: id, LAST_NAME: last, NAME: name }) as BXUser;

describe('dataImportEmployees', () => {
    it('сотрудники без повторов, по алфавиту фамилий', () => {
        const { options, names } = dataImportEmployees(
            [
                { allUsers: [user(3, 'Яковлев', 'Иван'), user(1, 'Авдеев', 'Пётр')] },
                { allUsers: [user(1, 'Авдеев', 'Пётр'), user(2, 'Борисова', 'Анна')] },
            ],
            null,
        );
        expect(options).toEqual([
            { value: '1', label: 'Авдеев Пётр' },
            { value: '2', label: 'Борисова Анна' },
            { value: '3', label: 'Яковлев Иван' },
        ]);
        expect(names.get('2')).toBe('Борисова Анна');
    });

    it('реальный пользователь вне структуры — только в именах, не в выборе', () => {
        const { options, names } = dataImportEmployees([], user(9, 'Суперов', 'Сергей'));
        expect(options).toEqual([]);
        expect(names.get('9')).toBe('Суперов Сергей');
    });

    it('без имени — id, а не пустая строка', () => {
        const { options } = dataImportEmployees([{ allUsers: [user(5, '', '')] }], null);
        expect(options[0]?.label).toBe('5');
    });
});
