import { describe, expect, it } from 'vitest';
import {
    combineReportSourceStatuses,
    failedReportSources,
    reportSourceStatus,
    type ReportSourceLoadState,
} from '../report-source-status.util';
import type { ReportLoadFailure } from '@/modules/shared/lib/report-load-failure/report-load-failure';

/*
 * Готовность событий и звонков для показа: цифры — только когда данные
 * пришли по действующему фильтру; пока грузятся — «загрузка», не «0».
 */

const state = (
    overrides: Partial<ReportSourceLoadState> = {},
): ReportSourceLoadState => ({
    isLoading: false,
    isFetched: true,
    failure: null,
    ...overrides,
});

const FAILED: ReportLoadFailure = {
    kind: 'calculation',
    keepsData: false,
    forceRefresh: false,
};
/** Упал «Пересчитать» загруженного ключа: данные того же периода на месте. */
const RECALC_FAILED: ReportLoadFailure = {
    kind: 'calculation',
    keepsData: true,
    forceRefresh: true,
};

describe('reportSourceStatus', () => {
    it('данные пришли и не перезапрашиваются — готово', () => {
        expect(reportSourceStatus(state(), false)).toBe('ready');
    });

    it('после смены ключа идёт запрос (данные очищены) — ждём', () => {
        expect(reportSourceStatus(state({ isLoading: true }), false)).toBe(
            'pending',
        );
    });

    it('ответа ещё не было — ждём', () => {
        expect(reportSourceStatus(state({ isFetched: false }), false)).toBe(
            'pending',
        );
    });

    it('запрос нового периода запланирован (стрелки) — ждём, даже с данными', () => {
        expect(reportSourceStatus(state(), true)).toBe('pending');
    });

    it('запрос упал — ошибка', () => {
        expect(reportSourceStatus(state({ failure: FAILED }), false)).toBe(
            'failed',
        );
    });

    it('упал «Пересчитать» загруженного ключа — готово: данные того же периода валидны', () => {
        expect(reportSourceStatus(state({ failure: RECALC_FAILED }), false)).toBe(
            'ready',
        );
    });

    it('после ошибки пошёл повтор — снова ждём', () => {
        expect(
            reportSourceStatus(state({ failure: FAILED, isLoading: true }), false),
        ).toBe('pending');
    });
});

describe('combineReportSourceStatuses', () => {
    it('оба готовы — готово', () => {
        expect(combineReportSourceStatuses(['ready', 'ready'])).toBe('ready');
    });

    it('один ждёт — ждут оба (половинный расчёт не показываем)', () => {
        expect(combineReportSourceStatuses(['ready', 'pending'])).toBe(
            'pending',
        );
        expect(combineReportSourceStatuses(['failed', 'pending'])).toBe(
            'pending',
        );
    });

    it('один упал, второй готов — ошибка', () => {
        expect(combineReportSourceStatuses(['failed', 'ready'])).toBe('failed');
    });
});

describe('failedReportSources', () => {
    const BOTH = { events: true, callings: true };
    const NONE = { report: null, calling: null };

    it('ничего не упало — пусто', () => {
        expect(failedReportSources(BOTH, NONE)).toEqual([]);
    });

    it('упали звонки — только звонки', () => {
        expect(
            failedReportSources(BOTH, { report: null, calling: FAILED }),
        ).toEqual([{ source: 'calling', keepsData: false }]);
    });

    it('упало то, что сейчас не нужно (заявка страницы снята), — не показываем', () => {
        expect(
            failedReportSources(
                { events: false, callings: false },
                { report: FAILED, calling: FAILED },
            ),
        ).toEqual([]);
    });

    it('упали оба — события, потом звонки', () => {
        expect(
            failedReportSources(BOTH, { report: RECALC_FAILED, calling: FAILED }),
        ).toEqual([
            { source: 'report', keepsData: true },
            { source: 'calling', keepsData: false },
        ]);
    });

    it('окно ~400 мс после стрелок — плашки нет: ошибка от прежнего периода', () => {
        expect(
            failedReportSources(BOTH, { report: FAILED, calling: FAILED }, true),
        ).toEqual([]);
    });
});
