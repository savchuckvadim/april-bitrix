import { describe, expect, it } from 'vitest';
import {
    DATA_AS_OF_THRESHOLD_MS,
    staleDataAsOf,
} from '../data-as-of.util';

/*
 * Одно правило подписи «Данные на ЧЧ:ММ» для дайджеста и KPI-отчёта: данные
 * отстают от сборки ответа больше чем на 2 минуты (по времени сервера).
 */

const GENERATED = '2026-12-23T09:40:00.000Z';
const before = (ms: number) =>
    new Date(Date.parse(GENERATED) - ms).toISOString();

describe('staleDataAsOf', () => {
    it('данные старше сборки больше порога — их момент', () => {
        const asOf = before(9 * 60_000);
        expect(staleDataAsOf(asOf, GENERATED)?.toISOString()).toBe(asOf);
    });

    it('ровно порог и меньше — подпись не нужна', () => {
        expect(staleDataAsOf(before(DATA_AS_OF_THRESHOLD_MS), GENERATED)).toBeNull();
        expect(staleDataAsOf(before(0), GENERATED)).toBeNull();
    });

    it('нет данных, нет сборки или даты неверные — подпись не нужна', () => {
        expect(staleDataAsOf(null, GENERATED)).toBeNull();
        expect(staleDataAsOf(undefined, GENERATED)).toBeNull();
        expect(staleDataAsOf(before(600_000), null)).toBeNull();
        expect(staleDataAsOf('не дата', GENERATED)).toBeNull();
        expect(staleDataAsOf(before(600_000), 'не дата')).toBeNull();
    });
});
