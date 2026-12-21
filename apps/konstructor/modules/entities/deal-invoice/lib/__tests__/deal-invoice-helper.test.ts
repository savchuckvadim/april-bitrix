import { beforeEach, describe, expect, it, vi } from 'vitest';
import { makeInvoice } from './fixtures';

const mocks = vi.hoisted(() => ({
    list: vi.fn(),
    cancel: vi.fn(),
    restore: vi.fn(),
    remove: vi.fn(),
    generate: vi.fn(),
}));

vi.mock('@workspace/nest-konstructor-api', () => ({
    getKonstructorInvoices: () => ({
        konstructorInvoiceApiList: mocks.list,
        konstructorInvoiceApiCancel: mocks.cancel,
        konstructorInvoiceApiRestore: mocks.restore,
        konstructorInvoiceApiRemove: mocks.remove,
        konstructorInvoiceApiGenerate: mocks.generate,
    }),
}));

import { DealInvoiceHelper } from '../api/deal-invoice-helper';

const action = { domain: 'portal.test', dealId: 37844, requesterUserId: '15' };

describe('DealInvoiceHelper', () => {
    beforeEach(() => vi.clearAllMocks());

    it('список: тело без варианта — вся сделка; ответ — items', async () => {
        const invoice = makeInvoice();
        mocks.list.mockResolvedValue({ items: [invoice] });
        const result = await new DealInvoiceHelper().list({ domain: 'portal.test', dealId: 37844 });
        expect(mocks.list).toHaveBeenCalledWith({ domain: 'portal.test', dealId: 37844 });
        expect(result).toEqual([invoice]);
    });

    it('список: вариант сужает запрос', async () => {
        mocks.list.mockResolvedValue({ items: [] });
        await new DealInvoiceHelper().list({ domain: 'portal.test', dealId: 37844, variantSmartId: 7 });
        expect(mocks.list).toHaveBeenCalledWith({ domain: 'portal.test', dealId: 37844, variantSmartId: 7 });
    });

    it('аннулирование и возврат: id и тело с сотрудником; ответ — обновлённый счёт', async () => {
        const updated = makeInvoice({ status: 'cancelled' });
        mocks.cancel.mockResolvedValue(updated);
        mocks.restore.mockResolvedValue(makeInvoice());
        const helper = new DealInvoiceHelper();
        expect(await helper.cancel('inv-1', action)).toBe(updated);
        await helper.restore('inv-1', action);
        expect(mocks.cancel).toHaveBeenCalledWith('inv-1', action);
        expect(mocks.restore).toHaveBeenCalledWith('inv-1', action);
    });

    it('удаление: тело с сотрудником, результат пуст', async () => {
        mocks.remove.mockResolvedValue({ removed: true });
        expect(await new DealInvoiceHelper().remove('inv-1', action)).toBeUndefined();
        expect(mocks.remove).toHaveBeenCalledWith('inv-1', action);
    });

    it('выдача счёта: тело уходит как есть, ответ возвращается без изменений', async () => {
        const response = { invoiceNumber: '121', savedToDeal: true, warnings: [], invoices: [], durationMs: 5 };
        mocks.generate.mockResolvedValue(response);
        const body = { operationId: 'op-1', dealId: 37844 } as never;
        expect(await new DealInvoiceHelper().generate(body)).toBe(response);
        expect(mocks.generate).toHaveBeenCalledWith(body);
    });
});
