import { describe, expect, it } from 'vitest';
import { isNumberWrittenByServer } from '../issued-number-write.util';

const response = { invoiceNumber: '112-552', savedToDeal: true, warnings: [] as string[] };

describe('номер выданного счёта: записал ли его сервер в поле сделки', () => {
    it('назначил сам и счёт в сделке: записал, посторонние замечания не мешают', () => {
        expect(isNumberWrittenByServer(response, '')).toBe(true);
        const warnings = ['Номер счёта не указан: взят следующий номер нумератора № 112-552', 'Товары не записаны'];
        expect(isNumberWrittenByServer({ ...response, warnings }, '112-551')).toBe(true);
    });

    it('номер прислал менеджер: сервер его в поле не пишет', () => {
        expect(isNumberWrittenByServer(response, ' 112-552 ')).toBe(false);
    });

    it('сервер сообщил, что поле не записалось', () => {
        const warnings = ['Номер № 112-552 не записан в поле сделки: не записано: QUERY_LIMIT_EXCEEDED'];
        expect(isNumberWrittenByServer({ ...response, warnings }, '')).toBe(false);
    });

    it('счёт не записан в сделку: до записи номера сервер не дошёл', () => {
        const warnings = ['Не удалось прикрепить файл к сделке: портал недоступен'];
        expect(isNumberWrittenByServer({ ...response, savedToDeal: false, warnings }, '')).toBe(false);
    });
});
