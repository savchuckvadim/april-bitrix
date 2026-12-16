import { describe, expect, it } from 'vitest';
import {
    combineReportSourceStatuses,
    failedReportSources,
    reportSourceStatus,
    type ReportSourceLoadState,
} from '../report-source-status.util';

/*
 * Готовность событий и звонков для показа: цифры — только когда данные
 * пришли по действующему фильтру; пока грузятся — «загрузка», не «0».
 */

const state = (
    overrides: Partial<ReportSourceLoadState> = {},
): ReportSourceLoadState => ({
    isLoading: false,
    isFetched: true,
    isFailed: false,
    ...overrides,
});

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
        expect(reportSourceStatus(state({ isFailed: true }), false)).toBe(
            'failed',
        );
    });

    it('после ошибки пошёл повтор — снова ждём', () => {
        expect(
            reportSourceStatus(state({ isFailed: true, isLoading: true }), false),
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

    it('ничего не упало — пусто', () => {
        expect(
            failedReportSources(BOTH, { report: false, calling: false }),
        ).toEqual([]);
    });

    it('упали звонки — только звонки', () => {
        expect(
            failedReportSources(BOTH, { report: false, calling: true }),
        ).toEqual(['calling']);
    });

    it('упало то, что вкладке не нужно, — не показываем', () => {
        expect(
            failedReportSources(
                { events: false, callings: false },
                { report: true, calling: true },
            ),
        ).toEqual([]);
    });

    it('упали оба — события, потом звонки', () => {
        expect(
            failedReportSources(BOTH, { report: true, calling: true }),
        ).toEqual(['report', 'calling']);
    });
});
