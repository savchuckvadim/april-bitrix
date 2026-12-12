import { describe, expect, it } from 'vitest';
import { dataImportErrorText } from '../lib/data-import-error';

const httpError = (status: number, message?: unknown) =>
    Object.assign(new Error(`Request failed with status code ${status}`), {
        response: { status, data: message === undefined ? {} : { resultCode: 1, message } },
    });

describe('dataImportErrorText', () => {
    it('понятный русский текст сервера — как есть', () => {
        const error = httpError(409, 'Запись этой загрузки уже начиналась — проверку дублей можно повторить только после отката.');
        expect(dataImportErrorText(error, 'duplicates')).toMatch(/только после отката/);
    });

    it('служебный текст сервера заменяется текстом по коду', () => {
        expect(dataImportErrorText(httpError(403, 'Forbidden resource'), 'write')).toMatch(/автор загрузки/);
        expect(dataImportErrorText(httpError(413, 'File too large'), 'upload')).toMatch(/до 10 МБ/);
        expect(dataImportErrorText(httpError(409), 'rollback')).toMatch(/Обновите страницу/);
    });

    it('ошибка сети — запасной текст действия без кодов', () => {
        const text = dataImportErrorText(new Error('Network Error'), 'cancel');
        expect(text).toBe('Не удалось остановить — попробуйте ещё раз');
        expect(text).not.toMatch(/\d{3}/);
    });

    it('незнакомый код — запасной текст действия', () => {
        expect(dataImportErrorText(httpError(502), 'upload')).toBe('Не удалось проверить файл — попробуйте ещё раз');
    });
});
