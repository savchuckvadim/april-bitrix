import { describe, expect, it } from 'vitest';
import callingStatisticsReducer, {
    callingStatisticsActions,
} from '../model/callingStatisticsSlice';
import type { ReportCallingData } from '../type/calling-type';

/*
 * Очистка статистики звонков под запрос нового ключа: данные и сведения о
 * расчёте уходят, «ответ был» остаётся.
 */

const ROW = { user: { ID: '1' }, callings: [] } as unknown as ReportCallingData;
const CALCULATION = {
    generatedAt: '2026-11-21T03:00:00.000Z',
    closedPeriod: true,
};

describe('callingStatisticsActions.clearData', () => {
    it('статистика и сведения о расчёте очищаются, «ответ был» остаётся', () => {
        const loaded = callingStatisticsReducer(
            undefined,
            callingStatisticsActions.setFetched([ROW], CALCULATION),
        );
        const state = callingStatisticsReducer(
            loaded,
            callingStatisticsActions.clearData(),
        );
        expect(state.items).toBeNull();
        expect(state.calculation).toBeNull();
        expect(state.isFetched).toBe(true);
    });

    it('загрузку не трогает', () => {
        const loading = callingStatisticsReducer(
            undefined,
            callingStatisticsActions.setLoading(true),
        );
        expect(
            callingStatisticsReducer(
                loading,
                callingStatisticsActions.clearData(),
            ).isLoading,
        ).toBe(true);
    });
});
