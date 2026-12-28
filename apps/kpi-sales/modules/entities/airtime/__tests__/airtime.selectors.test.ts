import { describe, expect, it } from 'vitest';
import type { RootState } from '@/modules/app/model/store';
import { formatMinutesClock } from '../lib/airtime-format.util';
import { selectTeamAirtimeStatus } from '../model/airtime.selectors';
import type { AirtimeStatus } from '../model/airtime-slice';

const KEY = '2026-12-28|2026-12-28|7_8';

const stateOf = (status: AirtimeStatus, requestKey: string | null) =>
    ({
        airtime: { team: { status, requestKey } },
        report: { date: { from: '2026-12-28', to: '2026-12-28' } },
        department: { current: [{ ID: '8' }, { ID: 7 }] },
    }) as unknown as RootState;

describe('selectTeamAirtimeStatus', () => {
    it.each([
        ['loading', 'pending'],
        ['queued', 'pending'],
        ['ready', 'ready'],
        ['error', 'failed'],
    ] as const)('%s по действующему фильтру — %s', (status, expected) => {
        expect(selectTeamAirtimeStatus(stateOf(status, KEY))).toBe(expected);
    });

    it('данные другого периода или сотрудников — ещё не спрашивали', () => {
        expect(
            selectTeamAirtimeStatus(stateOf('ready', '2026-12-27|2026-12-27|7_8')),
        ).toBe('idle');
        expect(selectTeamAirtimeStatus(stateOf('idle', null))).toBe('idle');
    });
});

describe('formatMinutesClock', () => {
    it('часы и минуты', () => {
        expect(formatMinutesClock(90)).toBe('1:30');
        expect(formatMinutesClock(5)).toBe('0:05');
        expect(formatMinutesClock(0)).toBe('0:00');
        expect(formatMinutesClock(615)).toBe('10:15');
    });
});
