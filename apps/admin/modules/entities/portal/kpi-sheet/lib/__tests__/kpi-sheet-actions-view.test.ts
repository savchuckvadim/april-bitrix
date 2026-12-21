import { describe, expect, it } from 'vitest';
import {
    KPI_SHEET_ACTIONS_TEXT,
    KPI_SHEET_WATCH,
} from '../../consts/kpi-sheet.const';
import type {
    KpiSheetCheckResult,
    KpiSheetDay,
    KpiSheetWriteResult,
} from '../../model';
import {
    checkOutcome,
    failedOutcome,
    isWriteSettled,
    writeOutcome,
    writeWatchOf,
} from '../kpi-sheet-actions-view';

/*
 * Итоги «Проверить доступ» и «Записать сейчас» — словами сервера, без
 * кодов; наблюдение за поставленной записью — до попытки по каждому дню
 * периода или до предела времени.
 */

const DOMAIN = 'alfacentr.bitrix24.ru';
const NOW = new Date(2026, 11, 21, 10, 0);
const AFTER = new Date(NOW.getTime() + 20_000).toISOString();
const LONG_BEFORE = new Date(2026, 11, 21, 4, 30).toISOString();

const checkResult = (
    patch: Partial<KpiSheetCheckResult> = {},
): KpiSheetCheckResult => ({
    domain: DOMAIN,
    ok: true,
    errorCode: null,
    message: 'Доступ есть: наш лист на месте, пробная запись прошла.',
    spreadsheetId: '1AbCdEfGhIjKlMnOpQrStUv',
    fileTitle: 'KPI отдела продаж 2026',
    tabName: 'April: данные',
    tabExisted: true,
    tabCreated: false,
    tabAdopted: false,
    probeWritten: true,
    serviceAccountEmail:
        'april-bitrix@april-kpi-report.iam.gserviceaccount.com',
    viaProxy: false,
    ms: 1850,
    requests: 3,
    notes: [],
    ...patch,
});

const writeResult = (
    patch: Partial<KpiSheetWriteResult> = {},
): KpiSheetWriteResult => ({
    domain: DOMAIN,
    status: 'queued',
    from: null,
    to: null,
    jobId: 'kpi-google-sheet:manual:alfacentr.bitrix24.ru:x:y:1',
    message: 'Запись последних дней (окно ночной записи) поставлена в очередь.',
    notes: [],
    ...patch,
});

const day = (date: string, attemptedAt: string | null): KpiSheetDay => ({
    day: date,
    status: 'ok',
    rowsCount: 20,
    syncedAt: attemptedAt,
    attemptedAt,
    error: null,
    note: null,
    write: null,
});

describe('«Проверить доступ»', () => {
    it('прошла — текст сервера, файл, лист, пробная запись, сколько заняло', () => {
        expect(checkOutcome(checkResult())).toEqual({
            text: 'Доступ есть: наш лист на месте, пробная запись прошла.',
            tone: 'ok',
            details: [
                'Файл: «KPI отдела продаж 2026»',
                'Лист «April: данные» на месте',
                KPI_SHEET_ACTIONS_TEXT.probeWritten,
                'Заняло 1,9 с, запросов к Google 3',
            ],
            notes: [],
        });
    });

    it('лист создан проверкой или принят как наш', () => {
        expect(
            checkOutcome(checkResult({ tabExisted: false, tabCreated: true }))
                .details,
        ).toContain('Лист «April: данные» создан проверкой');
        expect(
            checkOutcome(checkResult({ tabAdopted: true })).details,
        ).toContain('Лист «April: данные» принят как наш');
    });

    it('отказ — причина сервера, без кода; предупреждения отдельно', () => {
        const outcome = checkOutcome(
            checkResult({
                ok: false,
                errorCode: 'forbidden',
                message:
                    'Нет доступа к файлу: дайте адресу april-bitrix@april-kpi-report.iam.gserviceaccount.com права «Редактор».',
                fileTitle: null,
                tabExisted: false,
                probeWritten: false,
                viaProxy: true,
                notes: [
                    'Ночная запись выключена — пишется только по кнопке «Записать сейчас».',
                ],
            }),
        );
        expect(outcome.tone).toBe('error');
        expect(outcome.text).not.toContain('forbidden');
        expect(outcome.details).toEqual([
            'Заняло 1,9 с, запросов к Google 3, через прокси',
        ]);
        expect(outcome.notes).toHaveLength(1);
    });

    it('запрос не прошёл — текст ошибки', () => {
        expect(failedOutcome('Сервер админки не отвечает')).toEqual({
            text: 'Сервер админки не отвечает',
            tone: 'error',
            details: [],
            notes: [],
        });
    });
});

describe('«Записать сейчас»', () => {
    it('поставлено, уже идёт, таблица не задана — тон по исходу', () => {
        expect(writeOutcome(writeResult()).tone).toBe('ok');
        expect(
            writeOutcome(writeResult({ status: 'already-running' })).tone,
        ).toBe('warning');
        expect(
            writeOutcome(writeResult({ status: 'not-configured' })).tone,
        ).toBe('error');
    });

    it('текст — сервера; пустой — свой, без кода статуса', () => {
        expect(writeOutcome(writeResult()).text).toBe(
            'Запись последних дней (окно ночной записи) поставлена в очередь.',
        );
        const empty = writeOutcome(
            writeResult({ status: 'already-running', message: ' ' }),
        );
        expect(empty.text).toBe(KPI_SHEET_ACTIONS_TEXT.writeAlreadyRunning);
        expect(empty.text).not.toContain('already-running');
    });
});

describe('наблюдение за записью', () => {
    it('без дат в ответе — окно ночной записи; с датами — они', () => {
        expect(writeWatchOf(writeResult(), 3, NOW)?.range).toEqual({
            from: '2026-12-18',
            to: '2026-12-20',
        });
        expect(
            writeWatchOf(
                writeResult({ from: '2026-12-01', to: '2026-12-05' }),
                3,
                NOW,
            )?.range,
        ).toEqual({ from: '2026-12-01', to: '2026-12-05' });
    });

    it('запас на часы сервера и предел ожидания', () => {
        const watch = writeWatchOf(writeResult(), 3, NOW);
        expect(watch?.since).toBe(
            new Date(
                NOW.getTime() - KPI_SHEET_WATCH.clockSlackMs,
            ).toISOString(),
        );
        expect(watch?.until).toBe(NOW.getTime() + KPI_SHEET_WATCH.maxMs);
    });

    it('«уже идёт» — тоже следим; таблица не задана — нет', () => {
        expect(
            writeWatchOf(writeResult({ status: 'already-running' }), 3, NOW),
        ).not.toBeNull();
        expect(
            writeWatchOf(writeResult({ status: 'not-configured' }), 3, NOW),
        ).toBeNull();
    });

    it('дошла — у каждого дня периода попытка после нажатия', () => {
        const watch = writeWatchOf(writeResult(), 3, NOW);
        if (!watch) throw new Error('наблюдение не началось');
        const days = [
            day('2026-12-17', LONG_BEFORE),
            day('2026-12-18', AFTER),
            day('2026-12-19', AFTER),
            day('2026-12-20', LONG_BEFORE),
            day('2026-12-21', null),
        ];
        expect(isWriteSettled(days, watch)).toBe(false);
        expect(
            isWriteSettled(
                days.map(item =>
                    item.day === '2026-12-20' ? day(item.day, AFTER) : item,
                ),
                watch,
            ),
        ).toBe(true);
    });

    it('дней периода нет среди видимых — не дошла (кончится по времени)', () => {
        const watch = writeWatchOf(
            writeResult({ from: '2026-11-01', to: '2026-11-05' }),
            3,
            NOW,
        );
        if (!watch) throw new Error('наблюдение не началось');
        expect(isWriteSettled([day('2026-12-18', AFTER)], watch)).toBe(false);
    });
});
