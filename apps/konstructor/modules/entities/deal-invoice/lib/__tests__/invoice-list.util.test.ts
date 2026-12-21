import { describe, expect, it } from 'vitest';
import { setInvoicePayLink } from '../invoice-list.util';
import { makeInvoice } from './fixtures';

const link = {
    payUrl: 'https://pay.example/abc',
    qrUrl: null,
    status: 'pending' as const,
    email: 'a@b.ru',
    amount: 10000,
    createdAt: '2026-12-20T10:00:00.000Z',
    stale: false,
};

describe('setInvoicePayLink', () => {
    it('меняется только ссылка нужной строки', () => {
        const a = makeInvoice({ id: 'a' });
        const b = makeInvoice({ id: 'b' });
        const [nextA, nextB] = setInvoicePayLink([a, b], 'a', link);
        expect(nextA?.payLink).toEqual(link);
        expect(nextB).toBe(b);
    });

    it('итог аннулирования, пришедший раньше ответа выдачи, не затирается', () => {
        // список уже обновлён аннулированием, ответ выдачи применяется к нынешней строке
        const cancelled = makeInvoice({ id: 'a', status: 'cancelled', canCancel: false, canRestore: true });
        const [next] = setInvoicePayLink([cancelled], 'a', link);
        expect(next).toMatchObject({ status: 'cancelled', canRestore: true, payLink: link });
    });

    it('счёта нет в списке: список прежний по составу', () => {
        const a = makeInvoice({ id: 'a' });
        expect(setInvoicePayLink([a], 'zzz', link)).toEqual([a]);
    });
});
