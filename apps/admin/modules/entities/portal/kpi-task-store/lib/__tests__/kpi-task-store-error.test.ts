import { describe, expect, it } from 'vitest';
import { KPI_TASK_STORE_ERROR_TEXT } from '../../consts/kpi-task-store.const';
import { kpiTaskStoreErrorText } from '../kpi-task-store-error';

/*
 * Ошибки ручек хранилища задач — по-русски: свой текст сервера (в том числе
 * «портал не найден») как есть, 404 без русского текста — ручек на сервере
 * ещё нет (бэк admin не обновлён), а не «портал не найден».
 */

// Конверт ошибки бэка (GlobalExceptionFilter): { resultCode: 1, message }.
const httpError = (status: number, message: string) => ({
    message: `Request failed with status code ${status}`,
    response: { status, data: { resultCode: 1, message } },
});

describe('ошибки ручек хранилища задач', () => {
    it('404 без русского текста — у сервера нет этих ручек, а не «портал не найден»', () => {
        const text = kpiTaskStoreErrorText(
            httpError(404, 'Cannot GET /api/admin/kpi-task-store/status'),
        );
        expect(text).toBe(KPI_TASK_STORE_ERROR_TEXT.notFound);
        expect(text).toMatch(/бэк не обновлён/);
        expect(text).not.toMatch(/Портал/);
    });

    it('свой 404 «портал не найден» — по-русски с сервера, как есть', () => {
        expect(
            kpiTaskStoreErrorText(
                httpError(404, 'Портал не найден по домену p.bitrix24.ru'),
            ),
        ).toBe('Портал не найден по домену p.bitrix24.ru');
    });
});
