import { describe, expect, it } from 'vitest';
import { KPI_SHEET_ACTIONS_TEXT } from '../../consts/kpi-sheet.const';
import {
    isoToday,
    nightWindow,
    resolveWriteMode,
    writePeriodProblem,
    writeRequestOf,
} from '../kpi-sheet-period';

/*
 * «Записать сейчас»: окно ночной записи (N прошлых дней по вчера), выбор
 * дат не шире 62 дней и не в будущем, тело запроса — без дат для окна.
 */

const TODAY = new Date(2026, 11, 21, 10, 0);
const P = KPI_SHEET_ACTIONS_TEXT.problems;
const DOMAIN = 'alfacentr.bitrix24.ru';

describe('окно ночной записи', () => {
    it('N прошлых дней, вчера включительно', () => {
        expect(nightWindow(3, TODAY)).toEqual({
            from: '2026-12-18',
            to: '2026-12-20',
        });
        expect(nightWindow(1, TODAY)).toEqual({
            from: '2026-12-20',
            to: '2026-12-20',
        });
    });

    it('через границу месяца и года', () => {
        expect(nightWindow(31, new Date(2027, 0, 5))).toEqual({
            from: '2026-12-05',
            to: '2027-01-04',
        });
    });

    it('ноль и меньше — хотя бы вчера', () => {
        expect(nightWindow(0, TODAY)).toEqual({
            from: '2026-12-20',
            to: '2026-12-20',
        });
    });
});

describe('проверка выбранных дат', () => {
    it('хороший период — без замечаний, сегодня можно', () => {
        expect(
            writePeriodProblem({ from: '2026-12-01', to: '2026-12-21' }, TODAY),
        ).toBeNull();
        expect(isoToday(TODAY)).toBe('2026-12-21');
    });

    it('пустая дата, начало позже конца, конец в будущем', () => {
        expect(writePeriodProblem({ from: '', to: '2026-12-20' }, TODAY)).toBe(
            P.empty,
        );
        expect(
            writePeriodProblem({ from: '2026-12-20', to: '2026-12-10' }, TODAY),
        ).toBe(P.order);
        expect(
            writePeriodProblem({ from: '2026-12-20', to: '2026-12-22' }, TODAY),
        ).toBe(P.future);
    });

    it('62 дня можно, 63 — нет', () => {
        expect(
            writePeriodProblem({ from: '2026-10-21', to: '2026-12-21' }, TODAY),
        ).toBeNull();
        expect(
            writePeriodProblem({ from: '2026-10-20', to: '2026-12-21' }, TODAY),
        ).toBe(P.tooWide(62));
        expect(P.tooWide(62)).toBe('Не больше 62 дней за раз — сузьте период.');
    });
});

describe('тело запроса', () => {
    const range = { from: '2026-12-01', to: '2026-12-05' };

    it('окно ночной записи — без дат, выбранные даты — оба края', () => {
        expect(writeRequestOf(DOMAIN, 'window', range)).toEqual({
            domain: DOMAIN,
        });
        expect(writeRequestOf(DOMAIN, 'dates', range)).toEqual({
            domain: DOMAIN,
            ...range,
        });
    });

    it('значение переключателя → режим; непонятное — окно', () => {
        expect(resolveWriteMode('dates')).toBe('dates');
        expect(resolveWriteMode('window')).toBe('window');
        expect(resolveWriteMode('мусор')).toBe('window');
    });
});
