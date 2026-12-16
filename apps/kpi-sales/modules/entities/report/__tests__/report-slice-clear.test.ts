import { describe, expect, it } from 'vitest';
import reportReducer, {
    reportActions,
    type ReportState,
} from '../model/report-slice';
import type { Filter, ReportData } from '../model/types/report/report-type';

/*
 * Очистка данных под запрос нового ключа: строки и сведения о расчёте
 * уходят, «ответ был» и список действий остаются. Отметка «запрос периода
 * запланирован» (стрелки быстрых периодов) ставится и снимается отдельно от
 * загрузки.
 */

const ROW = { user: { ID: '1' }, kpi: [] } as unknown as ReportData;
const ACTION = { innerCode: 'call_done', name: 'Звонок' } as unknown as Filter;
const CALCULATION = {
    generatedAt: '2026-11-21T03:00:00.000Z',
    closedPeriod: true,
};

/** Отчёт загружен: строки, расчёт, действия. */
const loaded = (): ReportState => {
    let state = reportReducer(undefined, { type: '@@init' });
    state = reportReducer(
        state,
        reportActions.setFetchedReport({
            report: [ROW],
            dateFieldId: '',
            actionFieldId: '',
            calculation: CALCULATION,
        }),
    );
    return reportReducer(
        state,
        reportActions.setFetchedActions({
            actions: [ACTION],
            currentFilter: null,
        }),
    );
};

describe('reportActions.clearReportData', () => {
    it('строки и сведения о расчёте очищаются', () => {
        const state = reportReducer(loaded(), reportActions.clearReportData());
        expect(state.report).toEqual([]);
        expect(state.calculation).toBeNull();
    });

    it('«ответ был» и действия остаются', () => {
        const before = loaded();
        const state = reportReducer(before, reportActions.clearReportData());
        expect(state.isFetched).toBe(true);
        expect(state.actions).toBe(before.actions);
    });

    it('повторная очистка пустых данных состояние не меняет (поллинг не перерисовывает)', () => {
        const cleared = reportReducer(loaded(), reportActions.clearReportData());
        expect(reportReducer(cleared, reportActions.clearReportData())).toBe(
            cleared,
        );
    });
});

describe('reportActions.setPeriodRequestScheduled', () => {
    it('по умолчанию запрос периода не запланирован', () => {
        expect(
            reportReducer(undefined, { type: '@@init' })
                .isPeriodRequestScheduled,
        ).toBe(false);
    });

    it('ставится и снимается, загрузку не трогает', () => {
        const scheduled = reportReducer(
            loaded(),
            reportActions.setPeriodRequestScheduled(true),
        );
        expect(scheduled.isPeriodRequestScheduled).toBe(true);
        expect(scheduled.isLoading).toBe(false);
        expect(
            reportReducer(
                scheduled,
                reportActions.setPeriodRequestScheduled(false),
            ).isPeriodRequestScheduled,
        ).toBe(false);
    });
});
