import { describe, expect, it } from 'vitest';
import type { ReportData } from '@/modules/entities/report';
import { EReportType } from '@/modules/feature/report-widget-type/consts/report-type.consts';
import { pickHeadlineStat } from '../headline-stat.util';

/*
 * Заглавный показатель страницы сотрудника: «Результативные» — из
 * командного отчёта по событиям. Пока он считается, не загрузился или эта
 * колонка в предварительных цифрах ещё считается — числа нет (null, на
 * плитке «—»), а не 0.
 */

const USER_ID = 7;
const row = (id: number, resultative: number): ReportData =>
    ({
        id,
        user: { ID: String(id) },
        kpi: [
            {
                action: { innerCode: 'result_communication_done', name: 'Р' },
                count: resultative,
            },
        ],
    }) as unknown as ReportData;

describe('pickHeadlineStat — «Результативные»', () => {
    it.each([EReportType.All, EReportType.EVENTS])(
        'вкладка %s, события команды ещё не готовы — числа нет, а не 0',
        type => {
            expect(pickHeadlineStat(type, null, USER_ID, null)).toEqual({
                label: 'Результативные',
                value: null,
            });
        },
    );

    it('события готовы — число сотрудника', () => {
        expect(
            pickHeadlineStat(
                EReportType.EVENTS,
                { report: [row(3, 4), row(USER_ID, 37)], pending: [] },
                USER_ID,
                null,
            ).value,
        ).toBe(37);
    });

    it('предварительные цифры, колонка ещё считается — числа нет', () => {
        expect(
            pickHeadlineStat(
                EReportType.EVENTS,
                {
                    report: [row(USER_ID, 0)],
                    pending: ['result_communication_done'],
                },
                USER_ID,
                null,
            ).value,
        ).toBeNull();
    });

    it('предварительные цифры, считается другая колонка — число есть', () => {
        expect(
            pickHeadlineStat(
                EReportType.EVENTS,
                { report: [row(USER_ID, 12)], pending: ['tasks_overdue'] },
                USER_ID,
                null,
            ).value,
        ).toBe(12);
    });

    it('события готовы, сотрудника в них нет — 0 (за период ничего)', () => {
        expect(
            pickHeadlineStat(
                EReportType.EVENTS,
                { report: [row(3, 4)], pending: [] },
                USER_ID,
                null,
            ).value,
        ).toBe(0);
    });

    it('«Звонки» и «Объединённый» — из эфирного времени, события не нужны', () => {
        const airtime = { outgoingCount: 9, callsCount: 15 };
        expect(
            pickHeadlineStat(EReportType.CALLINGS, null, USER_ID, airtime),
        ).toEqual({ label: 'Звонков', value: 15 });
        expect(
            pickHeadlineStat(EReportType.MERGED, null, USER_ID, airtime),
        ).toEqual({ label: 'Исходящие звонки', value: 9 });
    });
});
