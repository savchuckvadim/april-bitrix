import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
    canShiftShownPeriod,
    isShownPeriodShifted,
    resolveFilterPeriod,
    shiftRangePeriod,
    shiftShownPeriod,
} from '../lib/period-navigation.util';
import { writeFilterPeriodMode } from '../lib/date-util';
import { quickPeriodInlineLabel } from '../lib/quick-period-label.util';
import {
    EReportDateMode,
    type ReportPeriod,
} from '../model/types/report/report-type';

/*
 * Период фильтра («что открывать по умолчанию») и показанный период
 * (навигация стрелками поверх фильтра) — решение владельца 15.12.
 */

const DAY = EReportDateMode.TODAY;
const WEEK = EReportDateMode.WEEK;
const MONTH = EReportDateMode.MONTH;
const RANGE = EReportDateMode.RANGE;

/** Вторник, 15 декабря 2026. */
const TODAY = new Date(2026, 11, 15, 14, 30);

describe('resolveFilterPeriod — период фильтра на сегодня', () => {
    it.each([
        [DAY, '2026-12-15', '2026-12-15'],
        [WEEK, '2026-12-14', '2026-12-20'],
        [MONTH, '2026-12-01', '2026-12-31'],
    ])('режим %s — всегда текущий, даты из фильтра не берутся', (mode, from, to) => {
        // В фильтре — даты прошлого (вкладку открыли давно): режим важнее.
        expect(
            resolveFilterPeriod(
                { mode, from: '2026-10-01', to: '2026-10-31', anchor: '2026-10-01' },
                TODAY,
            ),
        ).toEqual({ mode, from, to });
    });

    it('«Диапазон» — его даты', () => {
        expect(
            resolveFilterPeriod(
                { mode: RANGE, from: '2026-11-01', to: '2026-11-20' },
                TODAY,
            ),
        ).toEqual({ mode: RANGE, from: '2026-11-01', to: '2026-11-20' });
    });
});

describe('isShownPeriodShifted — показан не период фильтра', () => {
    const monthFilter: ReportPeriod = {
        mode: MONTH,
        from: '2026-12-01',
        to: '2026-12-31',
    };

    it('показан текущий месяц — не сдвинут', () => {
        expect(isShownPeriodShifted(monthFilter, monthFilter, TODAY)).toBe(false);
    });

    it('показан ноябрь при фильтре «Месяц» — сдвинут', () => {
        expect(
            isShownPeriodShifted(
                { mode: MONTH, from: '2026-11-01', to: '2026-11-30', anchor: '2026-11-01' },
                monthFilter,
                TODAY,
            ),
        ).toBe(true);
    });

    it('вкладка открыта со вчера: «День» вчерашний — уже не текущий', () => {
        const yesterday = { mode: DAY, from: '2026-12-14', to: '2026-12-14' };
        expect(isShownPeriodShifted(yesterday, yesterday, TODAY)).toBe(true);
    });

    it('«Диапазон»: те же даты — нет, сдвинутые — да', () => {
        const range = { mode: RANGE, from: '2026-11-01', to: '2026-11-20' };
        expect(isShownPeriodShifted(range, range, TODAY)).toBe(false);
        expect(
            isShownPeriodShifted(
                { mode: RANGE, from: '2026-10-12', to: '2026-10-31' },
                range,
                TODAY,
            ),
        ).toBe(true);
    });
});

describe('shiftRangePeriod — «Диапазон» стрелками на свою длину', () => {
    it('1–20 ноября (20 дней): назад — 12–31 октября, вперёд — 21 ноября – 10 декабря', () => {
        const range = { from: '2026-11-01', to: '2026-11-20' };
        expect(shiftRangePeriod(range, -1, TODAY)).toEqual({
            mode: RANGE,
            from: '2026-10-12',
            to: '2026-10-31',
        });
        expect(shiftRangePeriod(range, 1, TODAY)).toEqual({
            mode: RANGE,
            from: '2026-11-21',
            to: '2026-12-10',
        });
    });

    it('туда и обратно — тот же диапазон', () => {
        const back = shiftRangePeriod(
            { from: '2026-11-01', to: '2026-11-20' },
            -1,
            TODAY,
        );
        expect(back && shiftRangePeriod(back, 1, TODAY)).toEqual({
            mode: RANGE,
            from: '2026-11-01',
            to: '2026-11-20',
        });
    });

    it('вперёд, если новый диапазон начнётся после сегодня, — нельзя', () => {
        expect(
            shiftRangePeriod({ from: '2026-12-01', to: '2026-12-15' }, 1, TODAY),
        ).toBeNull();
        // начнётся сегодня — можно
        expect(
            shiftRangePeriod({ from: '2026-12-14', to: '2026-12-14' }, 1, TODAY),
        ).toEqual({ mode: RANGE, from: '2026-12-15', to: '2026-12-15' });
    });

    it('нераспознанные или перевёрнутые даты — null', () => {
        expect(shiftRangePeriod({ from: '', to: '2026-12-01' }, -1, TODAY)).toBeNull();
        expect(
            shiftRangePeriod({ from: '2026-12-10', to: '2026-12-01' }, -1, TODAY),
        ).toBeNull();
    });
});

describe('shiftShownPeriod / canShiftShownPeriod — стрелки от показанного', () => {
    it('месяц: от декабря назад — ноябрь, вперёд — нельзя', () => {
        const december = { mode: MONTH, from: '2026-12-01', to: '2026-12-31' };
        expect(shiftShownPeriod(december, -1, TODAY)).toEqual({
            mode: MONTH,
            from: '2026-11-01',
            to: '2026-11-30',
            anchor: '2026-11-01',
        });
        expect(canShiftShownPeriod(december, 1, TODAY)).toBe(false);
        expect(canShiftShownPeriod(december, -1, TODAY)).toBe(true);
    });

    it('неделя: от текущей назад — 7–13 декабря, обратно — текущая без опорной даты', () => {
        const back = shiftShownPeriod(
            { mode: WEEK, from: '2026-12-14', to: '2026-12-20' },
            -1,
            TODAY,
        );
        expect(back).toMatchObject({ from: '2026-12-07', to: '2026-12-13' });
        expect(back && shiftShownPeriod(back, 1, TODAY)).toEqual({
            mode: WEEK,
            from: '2026-12-14',
            to: '2026-12-20',
        });
    });

    it('«Диапазон» — на свою длину', () => {
        expect(
            shiftShownPeriod(
                { mode: RANGE, from: '2026-11-01', to: '2026-11-20' },
                -1,
                TODAY,
            ),
        ).toEqual({ mode: RANGE, from: '2026-10-12', to: '2026-10-31' });
    });
});

describe('writeFilterPeriodMode — режим в панели фильтров', () => {
    // Текущий период считается по часам — «сегодня» 15.12.2026
    beforeEach(() => {
        vi.useFakeTimers();
        vi.setSystemTime(TODAY);
    });
    afterEach(() => {
        vi.useRealTimers();
    });

    it('цепочка владельца: «Неделя» / «Месяц» сколько угодно раз — всегда текущие', () => {
        // Показан пролистанный ноябрь — режимы от него не считаются.
        const draft: ReportPeriod = {
            mode: MONTH,
            from: '2026-11-01',
            to: '2026-11-30',
            anchor: '2026-11-01',
        };
        for (let round = 0; round < 5; round += 1) {
            writeFilterPeriodMode(draft, WEEK);
            expect(draft).toEqual({ mode: WEEK, from: '2026-12-14', to: '2026-12-20' });
            writeFilterPeriodMode(draft, MONTH);
            expect(draft).toEqual({ mode: MONTH, from: '2026-12-01', to: '2026-12-31' });
        }
        writeFilterPeriodMode(draft, DAY);
        expect(draft).toEqual({ mode: DAY, from: '2026-12-15', to: '2026-12-15' });
    });

    it('«Диапазон» — те же даты, без опорной даты; без дат — текущая неделя', () => {
        const draft: ReportPeriod = {
            mode: MONTH,
            from: '2026-12-01',
            to: '2026-12-31',
        };
        writeFilterPeriodMode(draft, RANGE);
        expect(draft).toEqual({ mode: RANGE, from: '2026-12-01', to: '2026-12-31' });

        const empty: ReportPeriod = { mode: DAY, from: '', to: '' };
        writeFilterPeriodMode(empty, RANGE);
        expect(empty).toEqual({ mode: RANGE, from: '2026-12-14', to: '2026-12-20' });
    });
});

describe('quickPeriodInlineLabel — подпись внутри фразы', () => {
    it('«Сейчас открыт: ноябрь 2026» — со строчной буквы', () => {
        expect(
            quickPeriodInlineLabel(
                { mode: MONTH, from: '2026-11-01', to: '2026-11-30' },
                TODAY,
            ),
        ).toBe('ноябрь 2026');
        expect(
            quickPeriodInlineLabel(
                { mode: DAY, from: '2026-12-14', to: '2026-12-14' },
                TODAY,
            ),
        ).toBe('вчера, 14 декабря');
    });
});
