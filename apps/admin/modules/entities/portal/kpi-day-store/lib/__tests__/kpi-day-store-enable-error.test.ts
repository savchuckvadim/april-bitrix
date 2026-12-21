import { describe, expect, it } from 'vitest';
import {
    KPI_DAY_STORE_ENABLE_TEXT,
    KPI_DAY_STORE_ERROR_TEXT,
} from '../../consts/kpi-day-store.const';
import type { KpiDayStoreDay, KpiDayStoreStatus } from '../../model';
import {
    enableWarnings,
    monthCheck,
    monthCheckText,
} from '../kpi-day-store-enable';
import { kpiDayStoreErrorText } from '../kpi-day-store-error';

/*
 * Подтверждение «включено» (итог сверки за месяц, дни «нет» и «ошибка») и
 * ошибки ручек хранилища — по-русски, без «Request failed…» и кодов.
 */

const day = (
    date: string,
    patch: Partial<KpiDayStoreDay> = {},
): KpiDayStoreDay => ({
    day: date,
    status: 'ok',
    rowsCount: 10,
    syncedAt: null,
    closed: true,
    closedAt: null,
    error: null,
    check: null,
    ...patch,
});

const check = (matched: number, mismatched: number) => ({
    checkedAt: '2026-12-15T06:12:00.000Z',
    from: '2026-12-01',
    to: '2026-12-01',
    matched,
    matchedNonZero: matched - 1,
    mismatched,
    skipped: 1,
    notes: [],
    sample: [],
});

const summary = (missing: number, error: number) => ({
    ok: 2,
    error,
    missing,
    closed: 2,
    rows: 20,
});

const status = (patch: Partial<KpiDayStoreStatus> = {}): KpiDayStoreStatus => ({
    domain: 'april-garant.bitrix24.ru',
    from: '2026-12-01',
    to: '2026-12-02',
    summary: summary(0, 0),
    days: [
        day('2026-12-01', { check: check(10, 0) }),
        day('2026-12-02', { check: check(5, 0) }),
    ],
    calls: { summary: summary(0, 0), days: [] },
    ...patch,
});

describe('подтверждение «включено»', () => {
    it('сверка за месяц — сумма по дням со сверкой', () => {
        expect(monthCheck(status())).toEqual({
            days: 2,
            matched: 15,
            matchedNonZero: 13,
            mismatched: 0,
            skipped: 2,
        });
        expect(monthCheckText(monthCheck(status()))).toBe(
            'дней со сверкой 2: совпало 15 (ненулевых 13), разошлось 0, пропущено 2',
        );
    });

    it('сверки не было — пояснение', () => {
        const empty = status({ days: [day('2026-12-01')] });
        expect(monthCheckText(monthCheck(empty))).toBe(
            KPI_DAY_STORE_ENABLE_TEXT.noCheck,
        );
    });

    it('всё загружено и сошлось — предупреждений нет', () => {
        expect(enableWarnings(status())).toEqual([]);
    });

    it('расхождения, дни «нет» и «ошибка» у записей и звонков — предупреждения', () => {
        const warnings = enableWarnings(
            status({
                summary: summary(3, 1),
                days: [day('2026-12-01', { check: check(10, 2) })],
                calls: { summary: summary(0, 2), days: [] },
            }),
        );
        expect(warnings).toEqual([
            KPI_DAY_STORE_ENABLE_TEXT.mismatchWarning,
            KPI_DAY_STORE_ENABLE_TEXT.daysWarning('Записи', 3, 1),
            KPI_DAY_STORE_ENABLE_TEXT.daysWarning('Звонки', 0, 2),
        ]);
    });

    it('старый бэк без звонков — предупреждение только по записям', () => {
        const warnings = enableWarnings(
            status({ summary: summary(1, 0), calls: undefined }),
        );
        expect(warnings).toEqual([
            KPI_DAY_STORE_ENABLE_TEXT.daysWarning('Записи', 1, 0),
        ]);
    });
});

describe('ошибки ручек по-русски', () => {
    // Конверт ошибки бэка (GlobalExceptionFilter): { resultCode: 1, message }.
    const httpError = (status: number, message?: string) => ({
        message: `Request failed with status code ${status}`,
        response: {
            status,
            data: message ? { resultCode: 1, message } : {},
        },
    });
    // Отказ 400: причина — в errors, message — «Validation failed».
    const validationError = (...errors: string[]) => ({
        message: 'Request failed with status code 400',
        response: {
            status: 400,
            data: { resultCode: 1, message: 'Validation failed', errors },
        },
    });

    it('403 и 401 — понятной фразой, не текстом сервера', () => {
        expect(kpiDayStoreErrorText(httpError(403, 'Forbidden resource'))).toBe(
            KPI_DAY_STORE_ERROR_TEXT.forbidden,
        );
        expect(kpiDayStoreErrorText(httpError(401))).toBe(
            KPI_DAY_STORE_ERROR_TEXT.unauthorized,
        );
    });

    it('русский текст сервера — как есть (неверный период, портал не найден)', () => {
        const text = 'Начало периода (2026-12-10) позже конца (2026-12-01).';
        expect(kpiDayStoreErrorText(validationError(text))).toBe(text);
        expect(
            kpiDayStoreErrorText(
                httpError(404, 'Портал не найден по домену x.bitrix24.ru'),
            ),
        ).toBe('Портал не найден по домену x.bitrix24.ru');
    });

    it('400 без русской причины — общий текст про период', () => {
        expect(
            kpiDayStoreErrorText(validationError('from must be a string')),
        ).toBe(KPI_DAY_STORE_ERROR_TEXT.badRequest);
    });

    it('английский текст сервера не показываем', () => {
        expect(kpiDayStoreErrorText(httpError(404, 'Not Found'))).toBe(
            KPI_DAY_STORE_ERROR_TEXT.notFound,
        );
        expect(kpiDayStoreErrorText(httpError(500, 'Internal'))).toBe(
            KPI_DAY_STORE_ERROR_TEXT.other(500),
        );
    });

    it('сервер не ответил — пояснение про сеть', () => {
        expect(kpiDayStoreErrorText(new Error('Network Error'))).toBe(
            KPI_DAY_STORE_ERROR_TEXT.network,
        );
    });

    it('ни одна фраза не содержит «Request failed»', () => {
        for (const code of [401, 403, 404, 400, 502]) {
            expect(kpiDayStoreErrorText(httpError(code))).not.toContain(
                'Request failed',
            );
        }
    });
});
