import { describe, expect, it } from 'vitest';
import { createdDealInvoiceError, dealNotCreatedError, lateDealCreationError } from '../created-deal-error.util';

describe('форма не дождалась новой сделки', () => {
    const late = { error: 'ещё идёт', pendingText: 'ещё идёт', hasDeal: false, failure: null };

    it('создание идёт — текст тот же; сделка появилась — ошибки нет', () => {
        expect(lateDealCreationError(late)).toBe('ещё идёт');
        expect(lateDealCreationError({ ...late, hasDeal: true })).toBeNull();
        // поля в сделку не легли: сделка есть, о записи скажет тост
        expect(lateDealCreationError({ ...late, hasDeal: true, failure: 'Bitrix 500' })).toBeNull();
    });

    it('сделка не создалась — причина вместо «подождите»', () => {
        expect(lateDealCreationError({ ...late, failure: 'нет прав' })).toBe(
            'Сделка не создана, счёт не выставлен: нет прав',
        );
    });

    it('другие ошибки формы не трогаем', () => {
        expect(lateDealCreationError({ ...late, error: 'Сборка не сохранена', hasDeal: true })).toBe('Сборка не сохранена');
        expect(lateDealCreationError({ ...late, error: null, failure: 'нет прав' })).toBeNull();
    });
});

describe('отказы «Создать сделку и выставить счёт»', () => {
    it('сделка не создана — счёт не уходил, причина текстом бэка', () => {
        expect(dealNotCreatedError('Сделка уже создаётся, повторите через несколько секунд')).toBe(
            'Сделка не создана, счёт не выставлен: Сделка уже создаётся, повторите через несколько секунд',
        );
    });

    it('сделка создана, счёт отказал — так и сказано, без повтора «счёт не выставлен»', () => {
        expect(createdDealInvoiceError('Сервер временно недоступен. Повторите чуть позже.')).toBe(
            'Сделка создана, счёт не выставлен: Сервер временно недоступен. Повторите чуть позже.',
        );
        expect(createdDealInvoiceError('Вариант не создан, счёт не выставлен: смарт недоступен')).toBe(
            'Сделка создана, счёт не выставлен: Вариант не создан: смарт недоступен',
        );
        expect(createdDealInvoiceError('Сборка не сохранена: нет связи с сервером. Счёт не выставлен')).toBe(
            'Сделка создана, счёт не выставлен: Сборка не сохранена: нет связи с сервером',
        );
    });
});
