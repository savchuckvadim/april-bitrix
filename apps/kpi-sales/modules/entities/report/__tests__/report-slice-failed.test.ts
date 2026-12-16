import { describe, expect, it } from 'vitest';
import reportReducer, {
    reportActions,
    type ReportState,
} from '../model/report-slice';

const CALCULATION_ERROR = {
    kind: 'calculation',
    keepsData: false,
    forceRefresh: false,
} as const;

/*
 * Отметка «запрос событий по текущему ключу упал»: ставится ошибкой,
 * снимается новым запросом, данными и очисткой под новый ключ.
 */

const failed = (): ReportState => {
    const loading = reportReducer(
        undefined,
        reportActions.setLoadingReportStatus(true),
    );
    return reportReducer(loading, reportActions.setReportFailed(CALCULATION_ERROR));
};

describe('reportActions.setReportFailed', () => {
    it('загрузка снята, отметка ошибки стоит', () => {
        const state = failed();
        expect(state.isLoading).toBe(false);
        expect(state.failure).toEqual(CALCULATION_ERROR);
    });

    it('новый запрос снимает отметку', () => {
        const state = reportReducer(
            failed(),
            reportActions.setLoadingReportStatus(true),
        );
        expect(state.failure).toBeNull();
        expect(state.isLoading).toBe(true);
    });

    it('конец загрузки без данных отметку не снимает', () => {
        const state = reportReducer(
            failed(),
            reportActions.setLoadingReportStatus(false),
        );
        expect(state.failure).toEqual(CALCULATION_ERROR);
    });

    it('данные пришли — отметки нет', () => {
        const state = reportReducer(
            failed(),
            reportActions.setFetchedReport({
                report: [],
                dateFieldId: '',
                actionFieldId: '',
            }),
        );
        expect(state.failure).toBeNull();
    });

    it('очистка под новый ключ снимает отметку прежнего', () => {
        const state = reportReducer(failed(), reportActions.clearReportData());
        expect(state.failure).toBeNull();
    });
});
