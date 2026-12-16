import { describe, expect, it } from 'vitest';
import reportReducer, {
    reportActions,
    type ReportState,
} from '../model/report-slice';

/*
 * Отметка «запрос событий по текущему ключу упал»: ставится ошибкой,
 * снимается новым запросом, данными и очисткой под новый ключ.
 */

const failed = (): ReportState => {
    const loading = reportReducer(
        undefined,
        reportActions.setLoadingReportStatus(true),
    );
    return reportReducer(loading, reportActions.setReportFailed());
};

describe('reportActions.setReportFailed', () => {
    it('загрузка снята, отметка ошибки стоит', () => {
        const state = failed();
        expect(state.isLoading).toBe(false);
        expect(state.isFailed).toBe(true);
    });

    it('новый запрос снимает отметку', () => {
        const state = reportReducer(
            failed(),
            reportActions.setLoadingReportStatus(true),
        );
        expect(state.isFailed).toBe(false);
        expect(state.isLoading).toBe(true);
    });

    it('конец загрузки без данных отметку не снимает', () => {
        const state = reportReducer(
            failed(),
            reportActions.setLoadingReportStatus(false),
        );
        expect(state.isFailed).toBe(true);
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
        expect(state.isFailed).toBe(false);
    });

    it('очистка под новый ключ снимает отметку прежнего', () => {
        const state = reportReducer(failed(), reportActions.clearReportData());
        expect(state.isFailed).toBe(false);
    });
});
