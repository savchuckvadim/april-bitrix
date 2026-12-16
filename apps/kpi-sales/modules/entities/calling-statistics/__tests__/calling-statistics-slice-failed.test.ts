import { describe, expect, it } from 'vitest';
import callingStatisticsReducer, {
    callingStatisticsActions,
    type CallingStatisticsState,
} from '../model/callingStatisticsSlice';
import type { ReportCallingData } from '../type/calling-type';

const TRANSPORT_ERROR = {
    kind: 'transport',
    keepsData: false,
    forceRefresh: false,
} as const;

/*
 * Отметка «запрос статистики по текущему ключу упал»: ставится ошибкой,
 * снимается новым запросом, данными и очисткой под новый ключ. Ответ с
 * данными заканчивает загрузку сам (как у событий).
 */

const failed = (): CallingStatisticsState => {
    const loading = callingStatisticsReducer(
        undefined,
        callingStatisticsActions.setLoading(true),
    );
    return callingStatisticsReducer(loading, callingStatisticsActions.setFailed(TRANSPORT_ERROR));
};

describe('callingStatisticsActions.setFailed', () => {
    it('загрузка снята, отметка ошибки стоит', () => {
        const state = failed();
        expect(state.isLoading).toBe(false);
        expect(state.failure).toEqual(TRANSPORT_ERROR);
    });

    it('новый запрос снимает отметку', () => {
        const state = callingStatisticsReducer(
            failed(),
            callingStatisticsActions.setLoading(true),
        );
        expect(state.failure).toBeNull();
    });

    it('данные пришли — отметки нет, загрузка закончена', () => {
        const loading = callingStatisticsReducer(
            failed(),
            callingStatisticsActions.setLoading(true),
        );
        const state = callingStatisticsReducer(
            loading,
            callingStatisticsActions.setFetched([]),
        );
        expect(state.failure).toBeNull();
        expect(state.isLoading).toBe(false);
    });

    it('очистка под новый ключ снимает отметку прежнего', () => {
        const state = callingStatisticsReducer(
            failed(),
            callingStatisticsActions.clearData(),
        );
        expect(state.failure).toBeNull();
    });
});

describe('callingStatisticsActions.setFailed — данные не трогает', () => {
    it('упал пересчёт загруженного ключа: статистика того же периода остаётся', () => {
        const ROW = { user: { ID: '1' }, callings: [] } as unknown as ReportCallingData;
        const loaded = callingStatisticsReducer(
            undefined,
            callingStatisticsActions.setFetched([ROW]),
        );
        const state = callingStatisticsReducer(
            loaded,
            callingStatisticsActions.setFailed({
                kind: 'calculation',
                keepsData: true,
                forceRefresh: true,
            }),
        );
        expect(state.items).toEqual([ROW]);
        expect(state.failure?.keepsData).toBe(true);
    });
});
