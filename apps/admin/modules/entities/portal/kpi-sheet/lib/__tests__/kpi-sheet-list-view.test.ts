import { describe, expect, it } from 'vitest';
import {
    KPI_SHEET_LIST_TEXT,
    KPI_SHEET_PORTAL_ERROR_TEXT,
} from '../../consts/kpi-sheet-list.const';
import { KPI_SHEET_TEXT } from '../../consts/kpi-sheet.const';
import type { KpiSheetPortalItem, KpiSheetPortalList } from '../../model';
import {
    kpiSheetItemSpreadsheetView,
    kpiSheetLastWrittenView,
    kpiSheetListPendingText,
    kpiSheetListState,
    kpiSheetPortalErrorView,
    kpiSheetPortalOf,
} from '../kpi-sheet-list-view';

/*
 * Строка портала (общая страница и карточка): портал по домену, таблица,
 * последняя записанная дата с пометкой и ошибки записи за 31 день
 * (сколько дней и самая свежая) — словами.
 */

const WRITTEN_AT = new Date(2026, 11, 21, 4, 31).toISOString();
const FAILED_AT = new Date(2026, 11, 20, 4, 30).toISOString();
const SHEET_URL =
    'https://docs.google.com/spreadsheets/d/1AbCdEfGhIjKlMnOpQrStUv/edit';

const item = (patch: Partial<KpiSheetPortalItem> = {}): KpiSheetPortalItem => ({
    portalId: 12,
    domain: 'alfacentr.bitrix24.ru',
    enabled: true,
    spreadsheetId: '1AbCdEfGhIjKlMnOpQrStUv',
    spreadsheetUrl: SHEET_URL,
    tabName: 'April: данные',
    todayHourly: false,
    lastWrittenDay: '2026-12-20',
    lastWrittenAt: WRITTEN_AT,
    lastWrittenNote: null,
    errorDays: 0,
    lastError: null,
    ...patch,
});

const list = (portals: KpiSheetPortalItem[]): KpiSheetPortalList => ({
    keyPresent: true,
    serviceAccountEmail:
        'april-bitrix@april-kpi-report.iam.gserviceaccount.com',
    keyProblem: null,
    viaProxy: false,
    portals,
});

describe('портал в списке', () => {
    it('по домену без учёта регистра и пробелов; нет — null', () => {
        const data = list([
            item(),
            item({ portalId: 7, domain: 'gsr.bitrix24.ru' }),
        ]);
        expect(kpiSheetPortalOf(data, ' GSR.bitrix24.ru ')?.portalId).toBe(7);
        expect(kpiSheetPortalOf(data, 'other.bitrix24.ru')).toBeNull();
        expect(kpiSheetPortalOf(undefined, 'gsr.bitrix24.ru')).toBeNull();
    });

    it('таблица — ссылка; без ID — «не задана или не разбирается» как проблема', () => {
        expect(kpiSheetItemSpreadsheetView(item())).toEqual({
            kind: 'link',
            url: SHEET_URL,
        });
        expect(
            kpiSheetItemSpreadsheetView(
                item({ spreadsheetId: null, spreadsheetUrl: null }),
            ),
        ).toEqual({
            kind: 'text',
            text: KPI_SHEET_LIST_TEXT.noSpreadsheet,
            problem: true,
        });
    });
});

describe('последняя записанная дата', () => {
    it('день и когда записан; пометка «в другой таблице» — отдельно', () => {
        expect(kpiSheetLastWrittenView(item())).toEqual({
            text: '20.12 (записан 21.12 04:31)',
            note: null,
        });
        expect(
            kpiSheetLastWrittenView(item({ lastWrittenNote: 'в другой файл' }))
                .note,
        ).toBe('в другой файл');
    });

    it('не писали или портала нет в списке — «ещё не писали»', () => {
        expect(
            kpiSheetLastWrittenView(
                item({ lastWrittenDay: null, lastWrittenAt: null }),
            ).text,
        ).toBe(KPI_SHEET_TEXT.neverWritten);
        expect(kpiSheetLastWrittenView(null).text).toBe(
            KPI_SHEET_TEXT.neverWritten,
        );
    });
});

describe('ошибки записи за 31 день', () => {
    const NOT_FOUND = 'Таблица не найдена: ссылка неверна или файл удалён.';

    it('нет дней с ошибкой — null, даже если запись свежая', () => {
        expect(kpiSheetPortalErrorView(item())).toBeNull();
        expect(kpiSheetPortalErrorView(null)).toBeNull();
    });

    it('сколько дней и самая свежая: причина, день и попытка', () => {
        expect(
            kpiSheetPortalErrorView(
                item({
                    errorDays: 3,
                    lastError: {
                        day: '2026-12-19',
                        at: FAILED_AT,
                        error: NOT_FOUND,
                    },
                }),
            ),
        ).toEqual({
            count: 'Ошибки: 3 дн.',
            text: NOT_FOUND,
            newest: 'свежая — за 19.12 (попытка 20.12 04:30)',
        });
    });

    it('удачная запись другого дня ошибку не прячет — она в счёте', () => {
        // Последний записанный день (20.12) позже дня с ошибкой (19.12).
        const view = kpiSheetPortalErrorView(
            item({
                errorDays: 1,
                lastError: {
                    day: '2026-12-19',
                    at: FAILED_AT,
                    error: NOT_FOUND,
                },
            }),
        );
        expect(view?.count).toBe('Ошибки: 1 дн.');
    });

    it('без времени попытки и без текста — своё пояснение', () => {
        expect(
            kpiSheetPortalErrorView(
                item({
                    errorDays: 1,
                    lastError: { day: '2026-12-19', at: null, error: '' },
                }),
            ),
        ).toEqual({
            count: 'Ошибки: 1 дн.',
            text: KPI_SHEET_PORTAL_ERROR_TEXT.unknownReason,
            newest: 'свежая — за 19.12',
        });
    });

    it('сервер разошёлся сам с собой — показываем, а не прячем', () => {
        expect(
            kpiSheetPortalErrorView(item({ errorDays: 2, lastError: null })),
        ).toEqual({
            count: 'Ошибки: 2 дн.',
            text: KPI_SHEET_PORTAL_ERROR_TEXT.unknownReason,
            newest: null,
        });
        expect(
            kpiSheetPortalErrorView(
                item({
                    errorDays: 0,
                    lastError: {
                        day: '2026-12-19',
                        at: null,
                        error: NOT_FOUND,
                    },
                }),
            )?.count,
        ).toBe('Ошибки: 1 дн.');
    });
});

describe('список для карточки: грузится, не загрузился, готов', () => {
    const failed = {
        message: 'Request failed with status code 500',
        response: { status: 500, data: { resultCode: 1, message: 'Internal' } },
    };

    it('грузится — «загрузка…», а не «ещё не писали» и «нет»', () => {
        const state = kpiSheetListState({ data: undefined, error: null }, 'x');
        expect(state).toEqual({ kind: 'loading' });
        expect(kpiSheetListPendingText(state)).toBe(KPI_SHEET_TEXT.listLoading);
    });

    it('не загрузился — почему, по-русски', () => {
        const state = kpiSheetListState(
            { data: undefined, error: failed },
            'x',
        );
        expect(state.kind).toBe('failed');
        expect(kpiSheetListPendingText(state)).toBe(
            'не загрузилось: Сервер ответил ошибкой (код 500).',
        );
    });

    it('готов — строка портала или null; ошибка перечитки не прячет данные', () => {
        const data = list([item()]);
        expect(
            kpiSheetListState({ data, error: null }, 'alfacentr.bitrix24.ru'),
        ).toEqual({ kind: 'ready', item: item() });
        const missing = kpiSheetListState(
            { data, error: failed },
            'other.bitrix24.ru',
        );
        expect(missing).toEqual({ kind: 'ready', item: null });
        expect(kpiSheetListPendingText(missing)).toBeNull();
    });
});
