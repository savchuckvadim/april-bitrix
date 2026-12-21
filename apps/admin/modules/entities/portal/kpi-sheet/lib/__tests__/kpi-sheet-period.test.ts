import { describe, expect, it } from 'vitest';
import { KPI_SHEET_ACTIONS_TEXT } from '../../consts/kpi-sheet.const';
import {
    acceptKpiSheetMonth,
    isoToday,
    nightWindow,
    nightWindowWithSlack,
    resolveWriteMode,
    writePeriodProblem,
    writeRequestOf,
} from '../kpi-sheet-period';

/*
 * «Записать сейчас»: окно ночной записи (N прошлых дней по вчера), выбор
 * дат не шире 62 дней и не в будущем, тело запроса — без дат для окна;
 * окно с запасом на часовой пояс портала; месяц из поля выбора.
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

describe('окно с запасом на часовой пояс портала', () => {
    it('на день шире с каждой стороны: по сегодня включительно', () => {
        expect(nightWindowWithSlack(3, TODAY)).toEqual({
            from: '2026-12-17',
            to: '2026-12-21',
        });
    });

    it('портал днём впереди или позади — его окно внутри', () => {
        const wide = nightWindowWithSlack(3, TODAY);
        const ahead = nightWindow(3, new Date(2026, 11, 22, 1, 0));
        const behind = nightWindow(3, new Date(2026, 11, 20, 23, 0));
        for (const range of [ahead, behind]) {
            expect(range.from >= wide.from && range.to <= wide.to).toBe(true);
        }
    });
});

describe('месяц из поля выбора', () => {
    it('с 2020-01 по текущий — принимается', () => {
        expect(acceptKpiSheetMonth('2026-12', TODAY)).toBe('2026-12');
        expect(acceptKpiSheetMonth('2020-01', TODAY)).toBe('2020-01');
    });

    it('будущий, раньше 2020 и недонабранный год — нет', () => {
        expect(acceptKpiSheetMonth('2027-01', TODAY)).toBeNull();
        expect(acceptKpiSheetMonth('2019-12', TODAY)).toBeNull();
        expect(acceptKpiSheetMonth('0020-12', TODAY)).toBeNull();
        expect(acceptKpiSheetMonth('2026-13', TODAY)).toBeNull();
        expect(acceptKpiSheetMonth('', TODAY)).toBeNull();
    });
});
