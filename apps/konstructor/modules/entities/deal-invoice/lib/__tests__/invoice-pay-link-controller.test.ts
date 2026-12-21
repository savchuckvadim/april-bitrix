import { describe, expect, it, vi } from 'vitest';
import type { DealInvoicePayLinkResult } from '../../model';
import { createPayLinkController, type PayLinkDeps } from '../invoice-pay-link-controller';

const result: DealInvoicePayLinkResult = {
    payUrl: 'https://pay.example/abc',
    qrUrl: null,
    status: 'pending',
    email: 'client@example.com',
    amount: 10000,
    createdAt: '2026-12-20T10:00:00.000Z',
    stale: false,
    warnings: [],
};

const httpError = (code: string, message: string) =>
    Object.assign(new Error('Request failed with status code 400'), {
        isAxiosError: true,
        response: { status: 400, data: { message, code } },
    });

const setup = (createPayLink: PayLinkDeps['api']['createPayLink']) => {
    const deps = {
        api: { createPayLink },
        getScope: () => ({ domain: 'portal.test', dealId: 37844 }),
        onCreated: vi.fn(),
        reload: vi.fn().mockResolvedValue(undefined),
    } satisfies PayLinkDeps;
    return { deps, controller: createPayLinkController(deps) };
};

describe('createPayLinkController', () => {
    it('успех: тело с доменом, сделкой и обрезанным e-mail; строка обновляется', async () => {
        const { deps, controller } = setup(vi.fn().mockResolvedValue(result));
        const outcome = await controller.create({ id: 'inv-1' }, ' client@example.com ');
        expect(deps.api.createPayLink).toHaveBeenCalledWith('inv-1', {
            domain: 'portal.test',
            dealId: 37844,
            email: 'client@example.com',
        });
        expect(deps.onCreated).toHaveBeenCalledWith('inv-1', result);
        expect(outcome).toEqual({ type: 'created', result });
    });

    it('двойной клик: второй запрос не уходит, после ответа счёт снова свободен', async () => {
        let resolve!: (value: DealInvoicePayLinkResult) => void;
        const pending = new Promise<DealInvoicePayLinkResult>(ok => {
            resolve = ok;
        });
        const { deps, controller } = setup(vi.fn().mockReturnValueOnce(pending).mockResolvedValue(result));
        const first = controller.create({ id: 'inv-1' }, 'a@b.ru');
        expect(await controller.create({ id: 'inv-1' }, 'a@b.ru')).toEqual({ type: 'busy' });
        resolve(result);
        await first;
        expect(deps.api.createPayLink).toHaveBeenCalledTimes(1);
        expect((await controller.create({ id: 'inv-1' }, 'a@b.ru')).type).toBe('created');
    });

    it('отказ: исход с текстом, строка не трогается, список не перечитывается', async () => {
        const { deps, controller } = setup(
            vi.fn().mockRejectedValue(httpError('PAY_LINK_INVALID_EMAIL', 'Проверьте адрес почты')),
        );
        const outcome = await controller.create({ id: 'inv-1' }, 'bad');
        expect(outcome).toEqual({
            type: 'failed',
            error: { code: 'PAY_LINK_INVALID_EMAIL', text: 'Проверьте адрес почты' },
        });
        expect(deps.onCreated).not.toHaveBeenCalled();
        expect(deps.reload).not.toHaveBeenCalled();
    });

    it('сумма изменилась: список перечитывается, чтобы показать прежнюю ссылку', async () => {
        const { deps, controller } = setup(
            vi.fn().mockRejectedValue(httpError('PAY_LINK_AMOUNT_CHANGED', 'Сумма изменилась')),
        );
        const outcome = await controller.create({ id: 'inv-1' }, 'a@b.ru');
        expect(outcome.type).toBe('failed');
        expect(deps.reload).toHaveBeenCalledTimes(1);
    });

    it('сбой перечитывания не ломает исход отказа', async () => {
        const { deps, controller } = setup(
            vi.fn().mockRejectedValue(httpError('PAY_LINK_AMOUNT_CHANGED', 'Сумма изменилась')),
        );
        deps.reload.mockRejectedValue(new Error('net'));
        expect((await controller.create({ id: 'inv-1' }, 'a@b.ru')).type).toBe('failed');
    });
});
