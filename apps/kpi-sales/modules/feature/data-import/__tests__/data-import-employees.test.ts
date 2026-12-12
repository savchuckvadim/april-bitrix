import { describe, expect, it } from 'vitest';
import type { BXUser } from '@workspace/bx';
import { dataImportEmployeeNames } from '../lib/data-import-employees';

const user = (id: number, last: string, name: string): BXUser =>
    ({ ID: id, LAST_NAME: last, NAME: name }) as BXUser;

const employee = (id: number, name: string) => ({ id, name, position: null, departments: [] });

describe('dataImportEmployeeNames', () => {
    it('имена из структуры без повторов; без имени — id', () => {
        const names = dataImportEmployeeNames(
            [
                { allUsers: [user(3, 'Яковлев', 'Иван'), user(1, 'Авдеев', 'Пётр')] },
                { allUsers: [user(1, 'Авдеев', 'Пётр'), user(5, '', '')] },
            ],
            null,
            [],
        );
        expect(names.get('3')).toBe('Яковлев Иван');
        expect(names.get('5')).toBe('5');
        expect(names.size).toBe(3);
    });

    it('сотрудники портала вне отделов продаж (руководители) — тоже в именах', () => {
        const names = dataImportEmployeeNames([], null, [employee(7, 'Директоров Олег')]);
        expect(names.get('7')).toBe('Директоров Олег');
    });

    it('реальный пользователь вне структуры и вне списка — по профилю фрейма', () => {
        const names = dataImportEmployeeNames([], user(9, 'Суперов', 'Сергей'), []);
        expect(names.get('9')).toBe('Суперов Сергей');
    });
});
