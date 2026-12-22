import { describe, expect, it } from 'vitest';
import { format } from 'date-fns';
import { formatDataAsOf } from '../data-as-of.util';

const GENERATED = '2026-12-22T12:00:00.000Z';
const minutesBefore = (minutes: number) =>
    new Date(Date.parse(GENERATED) - minutes * 60_000).toISOString();

describe('formatDataAsOf', () => {
    it('копия старше сборки больше чем на 2 минуты — подпись с временем', () => {
        const asOf = minutesBefore(10);
        expect(formatDataAsOf(asOf, GENERATED, true)).toBe(
            `Данные на ${format(new Date(asOf), 'HH:mm')} · обновляются автоматически`,
        );
    });

    it('ровно 2 минуты и меньше — подписи нет', () => {
        expect(formatDataAsOf(minutesBefore(2), GENERATED, true)).toBeNull();
        expect(formatDataAsOf(minutesBefore(0), GENERATED, true)).toBeNull();
    });

    it('чуть больше 2 минут — подпись есть', () => {
        expect(formatDataAsOf(minutesBefore(2.1), GENERATED, true)).not.toBeNull();
    });

    it('поля нет или null (старый бэк) — подписи нет', () => {
        expect(formatDataAsOf(undefined, GENERATED, true)).toBeNull();
        expect(formatDataAsOf(null, GENERATED, true)).toBeNull();
    });

    it('нет generatedAt или даты неверные — подписи нет', () => {
        expect(formatDataAsOf(minutesBefore(10), undefined, true)).toBeNull();
        expect(formatDataAsOf('не дата', GENERATED, true)).toBeNull();
        expect(formatDataAsOf(minutesBefore(10), 'не дата', true)).toBeNull();
    });

    it('прошлый (закрытый) день — подписи нет, даже если копия старая', () => {
        expect(formatDataAsOf(minutesBefore(600), GENERATED, false)).toBeNull();
    });
});
