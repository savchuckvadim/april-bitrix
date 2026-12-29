import { describe, expect, it } from 'vitest';
import {
    getInitialPlanDate,
    isFarDate,
    isTimeChange,
    toPlanDate,
    withDay,
} from '../plan-date';

describe('дата плана', () => {
    it('поле пишет через пробел, в плане — через «T»', () => {
        expect(toPlanDate('2027-01-15 10:30')).toBe('2027-01-15T10:30');
        expect(toPlanDate('2027-01-15T10:30')).toBe('2027-01-15T10:30');
    });

    it('перевод не сдвигает срок', () => {
        const picked = '2027-01-15 10:30';
        expect(new Date(toPlanDate(picked))).toEqual(
            new Date(2027, 0, 15, 10, 30),
        );
    });

    it.each([
        ['только что открытая форма', '2026-12-29 15:20'],
        ['дату уже меняли', '2026-12-29T15:20'],
    ])('новый день — время прежнее: %s', (_name, current) => {
        expect(withDay(current, '2027-01-15')).toBe('2027-01-15T15:20');
    });

    it('времени ещё не было — десять утра', () => {
        expect(withDay('', '2027-01-15')).toBe('2027-01-15T10:00');
    });
});

it('у новой формы срок — текущие дата и время', () => {
    const now = new Date(2026, 11, 29, 9, 5);
    expect(getInitialPlanDate(now)).toBe('2026-12-29 09:05');
});

describe('isFarDate', () => {
    const now = new Date(2026, 11, 29, 12, 0);

    it.each([
        ['через три недели, но уже в другом году', '2027-01-20T10:00', false],
        ['ровно четыре месяца', '2027-04-30T10:00', false],
        ['пятый месяц', '2027-05-01T10:00', true],
        ['дата очищена', '', false],
    ])('%s', (_name, value, expected) => {
        expect(isFarDate(value, now)).toBe(expected);
    });
});

describe('isTimeChange', () => {
    it('другое время того же дня', () => {
        expect(isTimeChange('2027-01-15T10:30', '2027-01-15 11:00')).toBe(true);
    });

    it('щелчок по выбранному дню отдаёт сегодняшний — это не смена времени', () => {
        expect(isTimeChange('2027-01-15T10:30', '2026-12-29 10:30')).toBe(
            false,
        );
    });

    it('даты ещё не было — берём что пришло', () => {
        expect(isTimeChange('', '2026-12-29 10:30')).toBe(true);
    });
});
