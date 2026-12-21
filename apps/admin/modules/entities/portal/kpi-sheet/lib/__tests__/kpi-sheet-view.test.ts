import { describe, expect, it } from 'vitest';
import {
    KPI_SHEET_DAY_KINDS,
    KPI_SHEET_DAY_KIND_LABELS,
    KPI_SHEET_TEXT,
} from '../../consts/kpi-sheet.const';
import type {
    KpiSheetDay,
    KpiSheetSettings,
    KpiSheetStatus,
} from '../../model';
import {
    dateTimeLabel,
    dayLabel,
    daysWord,
    secondsLabel,
} from '../kpi-sheet-format';
import {
    kpiSheetBackfillText,
    kpiSheetDayCounts,
    kpiSheetDayKind,
    kpiSheetDayProblems,
    kpiSheetDayTitle,
    kpiSheetSpreadsheetView,
    kpiSheetSummaryText,
    shownKpiSheetStatus,
} from '../kpi-sheet-view';

/*
 * Карточка «Google-таблица KPI»: вид дня (записан, ошибка, в другой
 * таблице, не записан), подсказка, сводка, причины одной строкой на
 * несколько дней и подписи настроек — словами, без кодов.
 */

const NOTE =
    'Не записан в текущую таблицу: день записан в другой файл или лист. Запишите его заново кнопкой «Записать сейчас».';
const FORBIDDEN =
    'Нет доступа к файлу: дайте адресу april-bitrix@april-kpi-report.iam.gserviceaccount.com права «Редактор».';
// Местное время — подпись не зависит от пояса машины с тестами.
const WRITTEN_AT = new Date(2026, 11, 21, 4, 31).toISOString();

const day = (date: string, patch: Partial<KpiSheetDay> = {}): KpiSheetDay => ({
    day: date,
    status: 'ok',
    rowsCount: 20,
    syncedAt: WRITTEN_AT,
    attemptedAt: WRITTEN_AT,
    error: null,
    note: null,
    write: null,
    ...patch,
});

const settings = (patch: Partial<KpiSheetSettings> = {}): KpiSheetSettings => ({
    enabled: true,
    spreadsheetRaw:
        'https://docs.google.com/spreadsheets/d/1AbCdEfGhIjKlMnOpQrStUv/edit',
    spreadsheetId: '1AbCdEfGhIjKlMnOpQrStUv',
    spreadsheetUrl:
        'https://docs.google.com/spreadsheets/d/1AbCdEfGhIjKlMnOpQrStUv/edit',
    tabName: 'April: данные',
    todayHourly: false,
    backfillDays: 3,
    ...patch,
});

const WRITTEN = day('2026-12-17');
const FAILED_18 = day('2026-12-18', {
    status: 'error',
    error: FORBIDDEN,
    rowsCount: 0,
});
const FAILED_19 = day('2026-12-19', {
    status: 'error',
    error: FORBIDDEN,
    rowsCount: 0,
});
const ELSEWHERE = day('2026-12-20', {
    status: 'missing',
    rowsCount: 0,
    note: NOTE,
});
const MISSING = day('2026-12-21', {
    status: 'missing',
    rowsCount: 0,
    syncedAt: null,
    attemptedAt: null,
});
const MONTH: KpiSheetDay[] = [
    WRITTEN,
    FAILED_18,
    FAILED_19,
    ELSEWHERE,
    MISSING,
];

describe('вид дня', () => {
    it('записан, ошибка, в другой таблице, не записан', () => {
        expect(MONTH.map(kpiSheetDayKind)).toEqual([
            'written',
            'error',
            'error',
            'elsewhere',
            'missing',
        ]);
    });

    it('ошибка с пометкой «в другой таблице» — всё равно ошибка', () => {
        expect(
            kpiSheetDayKind(day('2026-12-18', { status: 'error', note: NOTE })),
        ).toBe('error');
    });

    it('подписи видов — по-русски, без кодов', () => {
        const labels = KPI_SHEET_DAY_KINDS.map(
            kind => KPI_SHEET_DAY_KIND_LABELS[kind],
        );
        expect(labels).toEqual([
            'записан',
            'ошибка',
            'в другой таблице',
            'не записан',
        ]);
        for (const label of labels) {
            expect(label).not.toMatch(/ok|error|missing|elsewhere/);
        }
    });
});

describe('подсказка дня', () => {
    it('записан — когда и сколько строк', () => {
        expect(kpiSheetDayTitle(WRITTEN)).toBe(
            '17.12 — записан 21.12 04:31, строк 20',
        );
    });

    it('ошибка — причина сервера; пометка — её текст; не писали — «не записан»', () => {
        expect(kpiSheetDayTitle(FAILED_18)).toBe(
            `18.12 — ошибка: ${FORBIDDEN}`,
        );
        expect(kpiSheetDayTitle(ELSEWHERE)).toBe(`20.12 — ${NOTE}`);
        expect(kpiSheetDayTitle(MISSING)).toBe('21.12 — не записан');
    });

    it('ошибка без текста — «причина не сохранена»', () => {
        expect(
            kpiSheetDayTitle(
                day('2026-12-18', { status: 'error', error: null }),
            ),
        ).toBe(`18.12 — ошибка: ${KPI_SHEET_TEXT.dayErrorUnknown}`);
    });
});

describe('сводка и причины', () => {
    it('сводка по видам дней, строки — из сводки сервера', () => {
        expect(kpiSheetDayCounts(MONTH)).toEqual({
            written: 1,
            error: 2,
            elsewhere: 1,
            missing: 1,
        });
        expect(kpiSheetSummaryText(MONTH, 20)).toBe(
            'записано 1, с ошибкой 2, в другой таблице 1, не записано 1, строк на листе 20',
        );
    });

    const EARLY_ELSEWHERE = day('2026-12-16', {
        status: 'missing',
        note: NOTE,
    });

    it('одна причина на несколько дней — одной строкой, ошибки раньше пометок', () => {
        expect(kpiSheetDayProblems([EARLY_ELSEWHERE, ...MONTH])).toEqual([
            { kind: 'error', text: FORBIDDEN, days: '18.12, 19.12' },
            { kind: 'elsewhere', text: NOTE, days: '16.12, 20.12' },
        ]);
    });

    it('все дни записаны — причин нет', () => {
        expect(kpiSheetDayProblems([WRITTEN, MISSING])).toEqual([]);
    });
});

describe('настройки словами', () => {
    it('таблица — ссылка; не задана; ссылка не разбирается', () => {
        expect(kpiSheetSpreadsheetView(settings())).toEqual({
            kind: 'link',
            url: 'https://docs.google.com/spreadsheets/d/1AbCdEfGhIjKlMnOpQrStUv/edit',
        });
        expect(
            kpiSheetSpreadsheetView(
                settings({
                    spreadsheetRaw: '',
                    spreadsheetId: null,
                    spreadsheetUrl: null,
                }),
            ),
        ).toEqual({ kind: 'text', text: 'не задана', problem: false });
        expect(
            kpiSheetSpreadsheetView(
                settings({
                    spreadsheetRaw: ' мусор ',
                    spreadsheetId: null,
                    spreadsheetUrl: null,
                }),
            ),
        ).toEqual({
            kind: 'text',
            text: 'ссылка не разбирается: «мусор»',
            problem: true,
        });
    });

    it('глубина ночной записи — число днями', () => {
        expect(kpiSheetBackfillText(1)).toBe('1 день, по вчера');
        expect(kpiSheetBackfillText(3)).toBe('3 дня, по вчера');
        expect(kpiSheetBackfillText(7)).toBe('7 дней, по вчера');
    });
});

describe('мелкие подписи', () => {
    it('дни словом', () => {
        expect([1, 2, 5, 11, 12, 21, 22, 25, 31].map(daysWord)).toEqual([
            'день',
            'дня',
            'дней',
            'дней',
            'дней',
            'день',
            'дня',
            'дней',
            'день',
        ]);
    });

    it('даты коротко; мусор — как есть или пусто', () => {
        expect(dayLabel('2026-12-05')).toBe('05.12');
        expect(dayLabel('мусор')).toBe('мусор');
        expect(dateTimeLabel(WRITTEN_AT)).toBe('21.12 04:31');
        expect(dateTimeLabel(null)).toBeNull();
        expect(dateTimeLabel('мусор')).toBeNull();
    });

    it('секунды с запятой', () => {
        expect(secondsLabel(1850)).toBe('1,9');
        expect(secondsLabel(0)).toBe('0,0');
    });
});

describe('что показать, если месяц не загрузился', () => {
    const status = (domain: string, from: string): KpiSheetStatus => ({
        keyPresent: true,
        serviceAccountEmail: null,
        keyProblem: null,
        viaProxy: false,
        domain,
        from,
        to: from,
        settings: settings(),
        storeEnabled: true,
        plansByDay: true,
        summary: { ok: 0, error: 0, missing: 0, rows: 0 },
        days: [],
    });
    const NOVEMBER = status('alfacentr.bitrix24.ru', '2026-11-01');
    const DECEMBER = status('alfacentr.bitrix24.ru', '2026-12-01');

    it('свежий ответ — он', () => {
        expect(
            shownKpiSheetStatus(DECEMBER, NOVEMBER, 'alfacentr.bitrix24.ru'),
        ).toEqual({ status: DECEMBER, stale: false });
    });

    it('свежего нет — прошлый удачный того же портала, с пометкой', () => {
        expect(
            shownKpiSheetStatus(undefined, NOVEMBER, 'ALFACENTR.bitrix24.ru'),
        ).toEqual({ status: NOVEMBER, stale: true });
    });

    it('прошлый — другого портала или его нет — ничего', () => {
        expect(
            shownKpiSheetStatus(undefined, NOVEMBER, 'gsr.bitrix24.ru'),
        ).toEqual({ status: null, stale: false });
        expect(
            shownKpiSheetStatus(undefined, null, 'alfacentr.bitrix24.ru'),
        ).toEqual({ status: null, stale: false });
    });
});
