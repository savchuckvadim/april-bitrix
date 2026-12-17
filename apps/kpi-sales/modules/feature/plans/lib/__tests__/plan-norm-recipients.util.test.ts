import { describe, expect, it } from 'vitest';
import {
    allNormEmployeesSelected,
    defaultNormRecipients,
    effectiveNormRecipients,
    normEmployeeOptions,
    normRecipientsOptions,
    parseNormRecipients,
    selectedNormEmployees,
    withAllNormEmployees,
    withoutNormEmployee,
} from '../plan-norm-recipients.util';

/*
 * «Кому» новой нормы: все или выбранные. Выбор — из сотрудников периметра
 * (тот же список, что был в выпадающем), можно убрать любого, «выбрать
 * всех из списка» добавляет недостающих, не трогая порядок уже выбранных.
 */

const EMPLOYEES = [
    { userId: 25, name: 'Анна' },
    { userId: 31, name: 'Борис' },
    { userId: 7, name: 'Вера' },
];

const OPTIONS = normEmployeeOptions(EMPLOYEES);

describe('режим «кому»', () => {
    it('переключатель — «Все сотрудники» и «Выбрать сотрудников»', () => {
        expect(normRecipientsOptions()).toEqual([
            { value: 'all', label: 'Все сотрудники' },
            { value: 'selected', label: 'Выбрать сотрудников' },
        ]);
        expect(parseNormRecipients('selected')).toBe('selected');
        expect(parseNormRecipients('employee')).toBeNull();
    });

    it('по умолчанию: с правом — «все», без — выбор', () => {
        expect(defaultNormRecipients(true)).toBe('all');
        expect(defaultNormRecipients(false)).toBe('selected');
    });

    it('без права «все» превращается в выбор (право пришло позже формы)', () => {
        expect(effectiveNormRecipients('all', true)).toBe('all');
        expect(effectiveNormRecipients('all', false)).toBe('selected');
        expect(effectiveNormRecipients('selected', true)).toBe('selected');
    });
});

describe('выбор сотрудников', () => {
    it('пункты списка — id строкой и имя, в порядке структуры', () => {
        expect(OPTIONS).toEqual([
            { value: '25', label: 'Анна' },
            { value: '31', label: 'Борис' },
            { value: '7', label: 'Вера' },
        ]);
    });

    it('убрать — только этого, остальные на местах', () => {
        expect(withoutNormEmployee(['31', '25', '7'], '25')).toEqual([
            '31',
            '7',
        ]);
        expect(withoutNormEmployee(['31'], '99')).toEqual(['31']);
    });

    it('выбрать всех — уже выбранные первыми, остальные по списку', () => {
        expect(withAllNormEmployees(['7'], OPTIONS)).toEqual(['7', '25', '31']);
        expect(withAllNormEmployees([], OPTIONS)).toEqual(['25', '31', '7']);
    });

    it('все выбраны — «выбрать всех» не нужна; пустой список — тоже', () => {
        expect(allNormEmployeesSelected(['7', '25'], OPTIONS)).toBe(false);
        expect(allNormEmployeesSelected(['7', '25', '31'], OPTIONS)).toBe(true);
        expect(allNormEmployeesSelected([], [])).toBe(true);
    });

    it('выбранные списком — имя; ушедшего из структуры — «Сотрудник №id»', () => {
        expect(selectedNormEmployees(['31', '404'], OPTIONS)).toEqual([
            { value: '31', label: 'Борис' },
            { value: '404', label: 'Сотрудник №404' },
        ]);
    });
});
