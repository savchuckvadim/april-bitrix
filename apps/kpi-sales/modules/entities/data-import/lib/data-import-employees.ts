import type { DataImportEmployee } from '../model/review-types';
import { DATA_IMPORT_TEXT } from './data-import.texts';

/** Вторая строка в списке: должность и отделы. */
export const employeeDetails = (employee: DataImportEmployee): string =>
    [employee.position, ...employee.departments]
        .filter((part): part is string => Boolean(part && part.trim()))
        .join(' · ');

const normalize = (text: string): string => text.toLowerCase().replace(/ё/g, 'е').trim();

/**
 * Поиск сотрудника: каждое слово запроса должно найтись в имени, должности
 * или отделе (регистр и «ё» не важны). Пустой запрос — все.
 */
export const filterEmployees = (
    employees: readonly DataImportEmployee[],
    query: string,
): DataImportEmployee[] => {
    const words = normalize(query).split(/\s+/).filter(Boolean);
    if (!words.length) return [...employees];
    return employees.filter(employee => {
        const haystack = normalize(
            [employee.name, employee.position ?? '', ...employee.departments].join(' '),
        );
        return words.every(word => haystack.includes(word));
    });
};

/** Выбранный сотрудник для чипа. */
export interface DataImportPickedEmployee {
    id: string;
    name: string;
}

/**
 * Выбранные в порядке выбора с именами: из списка портала, иначе из имён
 * структуры, иначе «Сотрудник 12» (уволенного могли выбрать раньше).
 */
export const pickedEmployees = (
    ids: readonly string[],
    employees: readonly DataImportEmployee[],
    names: ReadonlyMap<string, string>,
): DataImportPickedEmployee[] => {
    const byId = new Map(employees.map(employee => [String(employee.id), employee.name]));
    return ids.map(id => ({
        id,
        name: byId.get(id) ?? names.get(id) ?? DATA_IMPORT_TEXT.employee(id),
    }));
};

/** Отметить или снять сотрудника; порядок выбора сохраняется. */
export const toggleEmployee = (ids: readonly string[], id: string): string[] =>
    ids.includes(id) ? ids.filter(item => item !== id) : [...ids, id];

/** «Выбрать себя»: добавить себя к выбранным (без повтора). */
export const withSelf = (ids: readonly string[], selfId: string): string[] =>
    !selfId || ids.includes(selfId) ? [...ids] : [...ids, selfId];
