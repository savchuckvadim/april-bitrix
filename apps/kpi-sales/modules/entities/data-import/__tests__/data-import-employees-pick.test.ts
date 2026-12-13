import { describe, expect, it } from 'vitest';
import {
    employeeDetails,
    filterEmployees,
    pickedEmployees,
    toggleEmployee,
    withSelf,
} from '../lib/data-import-employees';
import type { DataImportEmployee } from '../model/review-types';

const employees: DataImportEmployee[] = [
    { id: 1, name: 'Петрова Анна', position: 'Менеджер', departments: ['Отдел продаж'] },
    { id: 2, name: 'Директоров Олег', position: 'Директор', departments: [] },
    { id: 3, name: 'Семёнова Ольга', position: null, departments: ['Бухгалтерия'] },
];

describe('выбор ответственных', () => {
    it('поиск по имени, должности и отделу; «ё» и регистр не важны', () => {
        expect(filterEmployees(employees, '').map(e => e.id)).toEqual([1, 2, 3]);
        expect(filterEmployees(employees, 'директор').map(e => e.id)).toEqual([2]);
        expect(filterEmployees(employees, 'семенова').map(e => e.id)).toEqual([3]);
        expect(filterEmployees(employees, 'отдел анна').map(e => e.id)).toEqual([1]);
        expect(filterEmployees(employees, 'никто')).toEqual([]);
    });

    it('вторая строка — должность и отделы; пустого нет', () => {
        expect(employeeDetails(employees[0]!)).toBe('Менеджер · Отдел продаж');
        expect(employeeDetails(employees[2]!)).toBe('Бухгалтерия');
    });

    it('чипы: имена из списка портала, иначе из структуры, иначе «Сотрудник N»', () => {
        expect(pickedEmployees(['2', '7', '9'], employees, new Map([['7', 'Из структуры']]))).toEqual([
            { id: '2', name: 'Директоров Олег' },
            { id: '7', name: 'Из структуры' },
            { id: '9', name: 'Сотрудник 9' },
        ]);
    });

    it('отметить / снять, «Выбрать себя» без повтора', () => {
        expect(toggleEmployee(['1'], '2')).toEqual(['1', '2']);
        expect(toggleEmployee(['1', '2'], '1')).toEqual(['2']);
        expect(withSelf(['1'], '5')).toEqual(['1', '5']);
        expect(withSelf(['1', '5'], '5')).toEqual(['1', '5']);
        expect(withSelf(['1'], '')).toEqual(['1']);
    });
});
