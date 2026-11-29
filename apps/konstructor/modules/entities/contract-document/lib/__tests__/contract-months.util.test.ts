import { describe, expect, it } from 'vitest';
import {
    MAX_CONTRACT_MONTHS,
    monthsBetweenDates,
    monthsFromQuantity,
    parseMonthsInput,
    resolveContractTerm,
} from '../contract-months.util';

describe('срок по датам договора: дата «по» входит в договор', () => {
    it('01.11.2026 – 31.10.2027 это ровно 12 месяцев', () => {
        expect(monthsBetweenDates('2026-11-01', '2027-10-31')).toEqual({ months: 12, fullMonths: 12, extraDays: 0 });
    });

    it('с середины месяца: 15.11.2026 – 14.11.2027 это 12 месяцев', () => {
        expect(monthsBetweenDates('2026-11-15', '2027-11-14')).toEqual({ months: 12, fullMonths: 12, extraDays: 0 });
    });

    it('полугодие и квартал с 1-го числа', () => {
        expect(monthsBetweenDates('2026-01-01', '2026-06-30')?.months).toBe(6);
        expect(monthsBetweenDates('2026-01-01', '2026-03-31')?.months).toBe(3);
        expect(monthsBetweenDates('2026-02-01', '2026-02-28')?.months).toBe(1);
    });

    it('високосный февраль: 01.02.2028 – 29.02.2028 это месяц', () => {
        expect(monthsBetweenDates('2028-02-01', '2028-02-29')?.months).toBe(1);
    });

    it('начало 31-го числа заканчивается в конце короткого месяца', () => {
        expect(monthsBetweenDates('2026-01-31', '2026-02-28')).toEqual({ months: 1, fullMonths: 1, extraDays: 0 });
        expect(monthsBetweenDates('2026-03-31', '2026-04-30')?.months).toBe(1);
    });

    it('год с 29 февраля високосного года', () => {
        expect(monthsBetweenDates('2028-02-29', '2029-02-28')).toEqual({ months: 12, fullMonths: 12, extraDays: 0 });
    });

    it('неполный месяц округляется вверх до целого', () => {
        // 12 полных месяцев и ещё 15 дней
        expect(monthsBetweenDates('2026-11-01', '2027-11-15')).toEqual({ months: 13, fullMonths: 12, extraDays: 15 });
        // 6 полных месяцев и ещё 16 дней
        expect(monthsBetweenDates('2026-01-10', '2026-07-25')).toEqual({ months: 7, fullMonths: 6, extraDays: 16 });
        // один лишний день
        expect(monthsBetweenDates('2026-11-01', '2027-11-01')).toEqual({ months: 13, fullMonths: 12, extraDays: 1 });
    });

    it('один день и срок короче месяца дают один месяц', () => {
        expect(monthsBetweenDates('2026-11-01', '2026-11-01')).toEqual({ months: 1, fullMonths: 0, extraDays: 1 });
        expect(monthsBetweenDates('2026-11-01', '2026-11-20')).toEqual({ months: 1, fullMonths: 0, extraDays: 20 });
    });

    it('нет даты, неверная дата, «с» позже «по» и срок за пределом дают null', () => {
        expect(monthsBetweenDates('', '2027-10-31')).toBeNull();
        expect(monthsBetweenDates('2026-11-01', '')).toBeNull();
        expect(monthsBetweenDates('2026-02-30', '2027-10-31')).toBeNull();
        expect(monthsBetweenDates('вчера', 'завтра')).toBeNull();
        expect(monthsBetweenDates('2027-11-01', '2026-11-01')).toBeNull();
        expect(monthsBetweenDates('2026-01-01', '2100-01-01')).toBeNull();
    });
});

describe('срок из строки ввода и из количества товара', () => {
    it('целое от 1 до предела', () => {
        expect(parseMonthsInput('12')).toBe(12);
        expect(parseMonthsInput(' 6 ')).toBe(6);
        expect(parseMonthsInput(String(MAX_CONTRACT_MONTHS))).toBe(MAX_CONTRACT_MONTHS);
    });

    it('пусто, ноль, дробь, текст и слишком большое дают null', () => {
        for (const raw of ['', '   ', '0', '1.5', '12 мес', 'abc', '-3', String(MAX_CONTRACT_MONTHS + 1)]) {
            expect(parseMonthsInput(raw)).toBeNull();
        }
    });

    it('количество месяцев округляется; меньше единицы и не число дают null', () => {
        expect(monthsFromQuantity(12)).toBe(12);
        expect(monthsFromQuantity(2.4)).toBe(2);
        expect(monthsFromQuantity(0.2)).toBeNull();
        expect(monthsFromQuantity(Number.NaN)).toBeNull();
    });
});

describe('источник срока бюджетной организации: даты, поле формы, количество товара', () => {
    const noDates = { start: '', end: '' };

    it('даты побеждают поле формы и количество', () => {
        const term = resolveContractTerm({ start: '2026-11-01', end: '2027-10-31', formMonths: '24', quantityMonths: 3 });
        expect(term).toMatchObject({ months: 12, source: 'dates', datesProblem: null });
        expect(term?.dates?.fullMonths).toBe(12);
    });

    it('дат нет: срок из поля формы', () => {
        expect(resolveContractTerm({ ...noDates, formMonths: '24', quantityMonths: 3 })).toMatchObject({
            months: 24,
            source: 'form',
            datesProblem: null,
        });
    });

    it('ни дат, ни поля: количество товара', () => {
        expect(resolveContractTerm({ ...noDates, formMonths: null, quantityMonths: 3 })).toMatchObject({
            months: 3,
            source: 'quantity',
        });
        expect(resolveContractTerm({ ...noDates, formMonths: '', quantityMonths: 3 })).toMatchObject({
            months: 3,
            source: 'quantity',
        });
    });

    it('заполнена одна дата: источник дальше по порядку, проблема помечена', () => {
        expect(resolveContractTerm({ start: '2026-11-01', end: '', formMonths: null, quantityMonths: 3 })).toMatchObject({
            source: 'quantity',
            datesProblem: 'incomplete',
        });
    });

    it('«с» позже «по»: проблема «неверные даты», срок из поля формы', () => {
        const term = resolveContractTerm({ start: '2027-11-01', end: '2026-11-01', formMonths: '18', quantityMonths: 3 });
        expect(term).toMatchObject({ months: 18, source: 'form', datesProblem: 'invalid' });
    });

    it('источников нет: null', () => {
        expect(resolveContractTerm({ ...noDates, formMonths: null, quantityMonths: 0 })).toBeNull();
    });
});
