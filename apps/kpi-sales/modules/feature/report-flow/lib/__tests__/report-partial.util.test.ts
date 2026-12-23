import { describe, expect, it } from 'vitest';
import type { ReportProvisional } from '@/modules/entities/report/model/types/report/report-provisional.type';
import {
    isPartialNewer,
    isSamePartial,
    toReportProvisional,
} from '../report-partial.util';

/*
 * Промежуточный ответ отчёта по частям: какие поля берутся из ответа и
 * когда он заменяет то, что уже на экране (время — сервера, generatedAt).
 */

const AT_0931 = '2026-12-23T06:31:00.000Z';
const AT_0940 = '2026-12-23T06:40:00.000Z';
const AT_0941 = '2026-12-23T06:41:00.000Z';

const provisional = (generatedAt: string | null): ReportProvisional => ({
    dataAsOf: AT_0931,
    pending: [],
    generatedAt,
});

describe('toReportProvisional', () => {
    it('берёт момент данных, колонки, которые ещё считаются, и время записи', () => {
        expect(
            toReportProvisional({
                dataAsOf: AT_0931,
                pending: ['tasks_overdue'],
                generatedAt: AT_0940,
            }),
        ).toEqual({
            dataAsOf: AT_0931,
            pending: ['tasks_overdue'],
            generatedAt: AT_0940,
        });
    });

    it('полей нет или они кривые — пусто, а не мусор', () => {
        expect(
            toReportProvisional({
                dataAsOf: '',
                pending: ['', 5 as unknown as string],
            }),
        ).toEqual({ dataAsOf: null, pending: [], generatedAt: null });
        expect(toReportProvisional({})).toEqual({
            dataAsOf: null,
            pending: [],
            generatedAt: null,
        });
    });
});

describe('isPartialNewer — заменять ли показанное', () => {
    it('экран пустой (новый ключ) или на нём снимок браузера — заменяет', () => {
        expect(
            isPartialNewer({ provisional: null, calculation: null }, AT_0940),
        ).toBe(true);
    });

    it('итог того же расчёта уже показан (опрос опоздал после WS) — не заменяет', () => {
        expect(
            isPartialNewer(
                { provisional: null, calculation: { generatedAt: AT_0941 } },
                AT_0940,
            ),
        ).toBe(false);
    });

    it('итог показан, а пришли цифры нового расчёта («Пересчитать») — заменяет', () => {
        expect(
            isPartialNewer(
                { provisional: null, calculation: { generatedAt: AT_0940 } },
                AT_0941,
            ),
        ).toBe(true);
    });

    it('те же предварительные цифры (опрос раз в 2–7 с) — не перерисовываются', () => {
        expect(
            isPartialNewer(
                { provisional: provisional(AT_0940), calculation: null },
                AT_0940,
            ),
        ).toBe(false);
    });

    it('более свежие предварительные цифры — заменяют', () => {
        expect(
            isPartialNewer(
                { provisional: provisional(AT_0940), calculation: null },
                AT_0941,
            ),
        ).toBe(true);
    });

    it('без времени не заменяет то, что показано со временем', () => {
        expect(
            isPartialNewer(
                { provisional: null, calculation: { generatedAt: AT_0940 } },
                null,
            ),
        ).toBe(false);
    });
});

describe('isSamePartial', () => {
    it('тот же момент записи — те же цифры', () => {
        expect(isSamePartial(provisional(AT_0940), provisional(AT_0940))).toBe(true);
    });

    it('другой момент, нет показанных или нет времени — не те же', () => {
        expect(isSamePartial(provisional(AT_0940), provisional(AT_0941))).toBe(false);
        expect(isSamePartial(null, provisional(AT_0940))).toBe(false);
        expect(isSamePartial(provisional(null), provisional(null))).toBe(false);
    });
});
