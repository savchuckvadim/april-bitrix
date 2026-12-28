import type { RootState } from '@/modules/app/model/store';
import { buildAirtimeRequestKey } from '../lib/airtime-request-key.util';

/**
 * Эфирное время команды по ДЕЙСТВУЮЩЕМУ фильтру отчёта: idle — его ещё не
 * спрашивали, pending — считается (частичные данные очереди тоже: неполная
 * сумма выглядела бы настоящей), failed — не загрузилось.
 */
export type TeamAirtimeStatus = 'idle' | 'pending' | 'ready' | 'failed';

export const selectTeamAirtimeStatus = (
    state: RootState,
): TeamAirtimeStatus => {
    const { status, requestKey } = state.airtime.team;
    const { from, to } = state.report.date;
    if (
        requestKey === null ||
        requestKey !==
            buildAirtimeRequestKey(from, to, state.department.current)
    ) {
        return 'idle';
    }
    if (status === 'ready') return 'ready';
    return status === 'error' ? 'failed' : 'pending';
};
