import { describe, expect, it } from 'vitest';
import {
    canShiftQuickPeriodForward,
    isCurrentQuickPeriod,
    parseAnchor,
    parseQuickPeriodMode,
    periodAnchor,
    quickPeriodDates,
    quickPeriodOf,
    shiftQuickPeriod,
    switchPeriodMode,
} from '../lib/quick-period.util';
import { quickPeriodLabel, spanLabel } from '../lib/quick-period-label.util';
import { EReportDateMode } from '../model/types/report/report-type';

/*
 * Быстрые периоды: день, неделя с понедельника, календарный месяц по любой
 * опорной дате; стрелки — на один такой период, в будущее за сегодня нельзя.
 */

const DAY = EReportDateMode.TODAY;
const WEEK = EReportDateMode.WEEK;
const MONTH = EReportDateMode.MONTH;

/** Вторник, 15 декабря 2026. */
const TODAY = new Date(2026, 11, 15, 14, 30);
const date = (y: number, m: number, d: number): Date => new Date(y, m - 1, d);

describe('quickPeriodDates — период по опорной дате', () => {
    it('день — сам день', () => {
        expect(quickPeriodDates(DAY, date(2026, 12, 3))).toEqual({
            from: '2026-12-03',
            to: '2026-12-03',
        });
    });

    it('неделя — с понедельника по воскресенье, и через границу месяца', () => {
        expect(quickPeriodDates(WEEK, date(2026, 12, 15))).toEqual({
            from: '2026-12-14',
            to: '2026-12-20',
        });
        // воскресенье относится к своей неделе, а не к следующей
        expect(quickPeriodDates(WEEK, date(2026, 12, 13))).toEqual({
            from: '2026-12-07',
            to: '2026-12-13',
        });
        expect(quickPeriodDates(WEEK, date(2026, 12, 1))).toEqual({
            from: '2026-11-30',
            to: '2026-12-06',
        });
    });

    it('месяц — календарный, в т. ч. февраль високосного года', () => {
        expect(quickPeriodDates(MONTH, date(2026, 12, 15))).toEqual({
            from: '2026-12-01',
            to: '2026-12-31',
        });
        expect(quickPeriodDates(MONTH, date(2028, 2, 10))).toEqual({
            from: '2028-02-01',
            to: '2028-02-29',
        });
    });
});

describe('shiftQuickPeriod — стрелки', () => {
    it('назад: вчера, прошлая неделя, прошлый месяц — с опорной датой', () => {
        expect(shiftQuickPeriod(DAY, TODAY, -1, TODAY)).toEqual({
            mode: DAY,
            from: '2026-12-14',
            to: '2026-12-14',
            anchor: '2026-12-14',
        });
        expect(shiftQuickPeriod(WEEK, TODAY, -1, TODAY)).toEqual({
            mode: WEEK,
            from: '2026-12-07',
            to: '2026-12-13',
            anchor: '2026-12-07',
        });
        expect(shiftQuickPeriod(MONTH, TODAY, -1, TODAY)).toEqual({
            mode: MONTH,
            from: '2026-11-01',
            to: '2026-11-30',
            anchor: '2026-11-01',
        });
    });

    it('месяц назад с 31-го числа не перескакивает месяц', () => {
        const march31 = date(2026, 3, 31);
        expect(shiftQuickPeriod(MONTH, march31, -1, TODAY)).toMatchObject({
            from: '2026-02-01',
            to: '2026-02-28',
        });
    });

    it('через границу года', () => {
        expect(
            shiftQuickPeriod(MONTH, date(2026, 1, 20), -1, TODAY),
        ).toMatchObject({
            from: '2025-12-01',
            to: '2025-12-31',
        });
        expect(
            shiftQuickPeriod(DAY, date(2026, 1, 1), -1, TODAY),
        ).toMatchObject({
            from: '2025-12-31',
        });
    });

    it('вперёд за сегодняшний период — нельзя', () => {
        expect(canShiftQuickPeriodForward(DAY, TODAY, TODAY)).toBe(false);
        expect(canShiftQuickPeriodForward(WEEK, TODAY, TODAY)).toBe(false);
        expect(canShiftQuickPeriodForward(MONTH, TODAY, TODAY)).toBe(false);
        expect(shiftQuickPeriod(WEEK, TODAY, 1, TODAY)).toBeNull();
    });

    it('вперёд в сегодняшний период — текущий, без опорной даты', () => {
        expect(canShiftQuickPeriodForward(DAY, date(2026, 12, 14), TODAY)).toBe(
            true,
        );
        expect(shiftQuickPeriod(DAY, date(2026, 12, 14), 1, TODAY)).toEqual({
            mode: DAY,
            from: '2026-12-15',
            to: '2026-12-15',
        });
        expect(shiftQuickPeriod(MONTH, date(2026, 11, 3), 1, TODAY)).toEqual({
            mode: MONTH,
            from: '2026-12-01',
            to: '2026-12-31',
        });
    });
});

describe('опорная дата', () => {
    it('период, в который попадает сегодня, — текущий', () => {
        expect(isCurrentQuickPeriod(WEEK, date(2026, 12, 20), TODAY)).toBe(
            true,
        );
        expect(isCurrentQuickPeriod(WEEK, date(2026, 12, 13), TODAY)).toBe(
            false,
        );
        expect(
            quickPeriodOf(MONTH, date(2026, 12, 2), TODAY),
        ).not.toHaveProperty('anchor');
    });

    it('опорная дата: своя, иначе начало показанного периода, иначе сегодня', () => {
        expect(parseAnchor('мусор')).toBeNull();
        expect(parseAnchor(undefined)).toBeNull();
        expect(periodAnchor({ anchor: '2026-13-45' }, TODAY)).toEqual(
            date(2026, 12, 15),
        );
        expect(periodAnchor({ anchor: '2026-11-03' }, TODAY)).toEqual(
            date(2026, 11, 3),
        );
        // вкладку открыли вчера на «Неделе»: стрелки — от показанной недели
        expect(periodAnchor({ from: '2026-12-07' }, TODAY)).toEqual(
            date(2026, 12, 7),
        );
    });

    it('значение переключателя → режим', () => {
        expect(parseQuickPeriodMode('week')).toBe(WEEK);
        expect(parseQuickPeriodMode('range')).toBeNull();
        expect(parseQuickPeriodMode('')).toBeNull();
    });
});

describe('подпись периода', () => {
    it('день: сегодня, вчера, иначе с днём недели и годом', () => {
        expect(
            quickPeriodLabel(
                { mode: DAY, from: '2026-12-15', to: '2026-12-15' },
                TODAY,
            ),
        ).toBe('Сегодня, 15 декабря');
        expect(
            quickPeriodLabel(
                { mode: DAY, from: '2026-12-14', to: '2026-12-14' },
                TODAY,
            ),
        ).toBe('Вчера, 14 декабря');
        expect(
            quickPeriodLabel(
                { mode: DAY, from: '2026-12-08', to: '2026-12-08' },
                TODAY,
            ),
        ).toBe('вт, 8 декабря 2026');
    });

    it('неделя и диапазон — без повторов месяца и года', () => {
        expect(
            quickPeriodLabel(
                { mode: WEEK, from: '2026-12-14', to: '2026-12-20' },
                TODAY,
            ),
        ).toBe('14–20 декабря 2026');
        expect(spanLabel(date(2026, 11, 30), date(2026, 12, 6))).toBe(
            '30 ноября – 6 декабря 2026',
        );
        expect(spanLabel(date(2025, 12, 29), date(2026, 1, 4))).toBe(
            '29 декабря 2025 – 4 января 2026',
        );
        expect(
            quickPeriodLabel(
                {
                    mode: EReportDateMode.RANGE,
                    from: '2026-12-01',
                    to: '2026-12-15',
                },
                TODAY,
            ),
        ).toBe('1–15 декабря 2026');
    });

    it('месяц — с большой буквы, пустые даты — пусто', () => {
        expect(
            quickPeriodLabel(
                { mode: MONTH, from: '2026-12-01', to: '2026-12-31' },
                TODAY,
            ),
        ).toBe('Декабрь 2026');
        expect(quickPeriodLabel({ mode: MONTH, from: '', to: '' }, TODAY)).toBe(
            '',
        );
    });
});

describe('switchPeriodMode — смена режима без прыжка на сегодня', () => {
    it('прошлая неделя → «Месяц»: месяц этой недели; → «День»: её первый день', () => {
        const week = {
            mode: WEEK,
            from: '2026-11-23',
            to: '2026-11-29',
            anchor: '2026-11-23',
        };
        expect(switchPeriodMode(week, MONTH, TODAY)).toEqual({
            mode: MONTH,
            from: '2026-11-01',
            to: '2026-11-30',
            anchor: '2026-11-01',
        });
        expect(switchPeriodMode(week, DAY, TODAY)).toMatchObject({
            from: '2026-11-23',
            anchor: '2026-11-23',
        });
    });

    it('сегодняшний день → «Неделя»: текущая неделя без опорной даты', () => {
        expect(
            switchPeriodMode(
                { mode: DAY, from: '2026-12-15', to: '2026-12-15' },
                WEEK,
                TODAY,
            ),
        ).toEqual({ mode: WEEK, from: '2026-12-14', to: '2026-12-20' });
    });

    it('из диапазона — по его концу, но не позже сегодня', () => {
        expect(
            switchPeriodMode(
                {
                    mode: EReportDateMode.RANGE,
                    from: '2026-10-01',
                    to: '2026-10-20',
                },
                DAY,
                TODAY,
            ),
        ).toMatchObject({ from: '2026-10-20' });
        expect(
            switchPeriodMode(
                {
                    mode: EReportDateMode.RANGE,
                    from: '2026-12-01',
                    to: '2027-01-10',
                },
                DAY,
                TODAY,
            ),
        ).toEqual({ mode: DAY, from: '2026-12-15', to: '2026-12-15' });
    });

    it('«Диапазон» — показанные даты', () => {
        expect(
            switchPeriodMode(
                {
                    mode: MONTH,
                    from: '2026-11-01',
                    to: '2026-11-30',
                    anchor: '2026-11-01',
                },
                EReportDateMode.RANGE,
                TODAY,
            ),
        ).toEqual({
            mode: EReportDateMode.RANGE,
            from: '2026-11-01',
            to: '2026-11-30',
        });
    });
});
