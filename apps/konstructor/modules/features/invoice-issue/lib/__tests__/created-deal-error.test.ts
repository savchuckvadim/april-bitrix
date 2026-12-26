import { describe, expect, it } from 'vitest';
import { createdDealInvoiceError, dealNotCreatedError } from '../created-deal-error.util';

describe('отказы «Создать сделку и выставить счёт»', () => {
    it('сделка не создана — счёт не уходил', () => {
        expect(dealNotCreatedError('Network Error')).toBe('Сделка не создана, счёт не выставлен: Network Error');
    });

    it('сделка создана, счёт отказал — так и сказано, без повтора «счёт не выставлен»', () => {
        expect(createdDealInvoiceError('Request failed with status code 500')).toBe(
            'Сделка создана, счёт не выставлен: Request failed with status code 500',
        );
        expect(createdDealInvoiceError('Вариант не создан, счёт не выставлен: смарт недоступен')).toBe(
            'Сделка создана, счёт не выставлен: Вариант не создан: смарт недоступен',
        );
        expect(createdDealInvoiceError('Сборка не сохранена: Network Error. Счёт не выставлен')).toBe(
            'Сделка создана, счёт не выставлен: Сборка не сохранена: Network Error',
        );
    });
});
