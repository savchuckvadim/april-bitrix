import { describe, expect, it } from 'vitest';
import callingStatisticsReducer, {
    callingStatisticsActions,
    type CallingStatisticsState,
} from '../model/callingStatisticsSlice';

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
    return callingStatisticsReducer(loading, callingStatisticsActions.setFailed());
};

describe('callingStatisticsActions.setFailed', () => {
    it('загрузка снята, отметка ошибки стоит', () => {
        const state = failed();
        expect(state.isLoading).toBe(false);
        expect(state.isFailed).toBe(true);
    });

    it('новый запрос снимает отметку', () => {
        const state = callingStatisticsReducer(
            failed(),
            callingStatisticsActions.setLoading(true),
        );
        expect(state.isFailed).toBe(false);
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
        expect(state.isFailed).toBe(false);
        expect(state.isLoading).toBe(false);
    });

    it('очистка под новый ключ снимает отметку прежнего', () => {
        const state = callingStatisticsReducer(
            failed(),
            callingStatisticsActions.clearData(),
        );
        expect(state.isFailed).toBe(false);
    });
});
