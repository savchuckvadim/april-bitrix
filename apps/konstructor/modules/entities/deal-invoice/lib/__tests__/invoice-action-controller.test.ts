import { describe, expect, it, vi } from 'vitest';
import {
    createInvoiceActionController,
    type InvoiceActionDeps,
} from '../invoice-action-controller';
import type { DealInvoice } from '../../model';
import { makeInvoice } from './fixtures';

const request = { domain: 'portal.test', dealId: 37844, requesterUserId: '15' };

const deferred = <T>() => {
    let resolve!: (value: T) => void;
    let reject!: (reason: unknown) => void;
    const promise = new Promise<T>((ok, fail) => {
        resolve = ok;
        reject = fail;
    });
    return { promise, resolve, reject };
};

const httpError = (status: number, message: string) =>
    Object.assign(new Error(`Request failed with status code ${status}`), {
        isAxiosError: true,
        response: { status, data: { message } },
    });

const setup = (items: DealInvoice[], api: Partial<InvoiceActionDeps['api']> = {}) => {
    const busyLog: string[][] = [];
    const deps = {
        api: {
            cancel: vi.fn(),
            restore: vi.fn(),
            remove: vi.fn().mockResolvedValue(undefined),
            ...api,
        },
        getRequest: () => request,
        getItems: () => items,
        onUpdated: vi.fn(),
        onRemoved: vi.fn(),
        reload: vi.fn().mockResolvedValue(undefined),
        notify: { success: vi.fn(), warning: vi.fn(), error: vi.fn() },
        onBusyChange: (ids: ReadonlySet<string>) => busyLog.push([...ids].sort()),
    } satisfies InvoiceActionDeps;
    return { deps, controller: createInvoiceActionController(deps), busyLog };
};

describe('createInvoiceActionController', () => {
    it('аннулирование: тело с сотрудником, обновлённый счёт встаёт в список, тост успеха, без перезагрузки', async () => {
        const updated = makeInvoice({ status: 'cancelled' });
        const { deps, controller } = setup([makeInvoice()], { cancel: vi.fn().mockResolvedValue(updated) });
        expect(await controller.run('cancel', makeInvoice())).toBe(true);
        expect(deps.api.cancel).toHaveBeenCalledWith('inv-1', request);
        expect(deps.onUpdated).toHaveBeenCalledWith(updated);
        expect(deps.notify.success).toHaveBeenCalledWith('Счёт 120 аннулирован');
        expect(deps.reload).not.toHaveBeenCalled();
    });

    it('аннулирование со ссылкой на оплату: предупреждения уходят после успеха, в список строка без них', async () => {
        const updated = makeInvoice({ status: 'cancelled' });
        const warning = 'По счёту № 120 выдана ссылка на оплату, она продолжает работать: предупредите клиента';
        const { deps, controller } = setup([makeInvoice()], {
            cancel: vi.fn().mockResolvedValue({ ...updated, warnings: [warning] }),
        });
        expect(await controller.run('cancel', makeInvoice())).toBe(true);
        expect(deps.onUpdated).toHaveBeenCalledWith(updated);
        expect(deps.notify.success).toHaveBeenCalledWith('Счёт 120 аннулирован');
        expect(deps.notify.warning).toHaveBeenCalledWith(warning);
        // сначала «аннулирован», потом предупреждение
        expect(deps.notify.success.mock.invocationCallOrder[0]).toBeLessThan(
            deps.notify.warning.mock.invocationCallOrder[0]!,
        );
    });

    it('два действия подряд по разным счетам: занятость каждого держится до его собственного ответа', async () => {
        const first = deferred<DealInvoice>();
        const second = deferred<DealInvoice>();
        const cancel = vi.fn().mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise);
        const a = makeInvoice({ id: 'a' });
        const b = makeInvoice({ id: 'b', number: '121' });
        const { controller, busyLog } = setup([a, b], { cancel });
        const runA = controller.run('cancel', a);
        const runB = controller.run('cancel', b);
        first.resolve(a);
        await runA;
        // ответ по первому счёту не снял занятость второго
        expect(busyLog.at(-1)).toEqual(['b']);
        // повторный клик по занятому счёту запроса не шлёт
        expect(await controller.run('cancel', b)).toBe(false);
        expect(cancel).toHaveBeenCalledTimes(2);
        second.resolve(b);
        await runB;
        expect(busyLog.at(-1)).toEqual([]);
    });

    it('удаление последней версии: у номера остались другие версии, список перечитывается', async () => {
        const v1 = makeInvoice({ id: 'v1', version: 1, superseded: true, status: 'cancelled' });
        const v2 = makeInvoice({ id: 'v2', version: 2, status: 'cancelled', canRemove: true });
        const { deps, controller } = setup([v2, v1]);
        expect(await controller.run('remove', v2)).toBe(true);
        expect(deps.onRemoved).toHaveBeenCalledWith('v2');
        expect(deps.reload).toHaveBeenCalledTimes(1);
    });

    it('удаление единственной версии номера: перезагрузки нет', async () => {
        const only = makeInvoice({ id: 'x', status: 'cancelled', canRemove: true });
        const { deps, controller } = setup([only, makeInvoice({ id: 'y', number: '999' })]);
        await controller.run('remove', only);
        expect(deps.onRemoved).toHaveBeenCalledWith('x');
        expect(deps.reload).not.toHaveBeenCalled();
    });

    it('409: тост с текстом сервера и перезагрузка списка', async () => {
        const cancel = vi.fn().mockRejectedValue(httpError(409, 'Счёт уже оплачен в 1С'));
        const { deps, controller } = setup([makeInvoice()], { cancel });
        expect(await controller.run('cancel', makeInvoice())).toBe(false);
        expect(deps.notify.error).toHaveBeenCalledWith('Не удалось аннулировать счёт', 'Счёт уже оплачен в 1С');
        expect(deps.onUpdated).not.toHaveBeenCalled();
        expect(deps.reload).toHaveBeenCalledTimes(1);
    });

    it('404 тоже перечитывает список; 403 и 502 нет', async () => {
        for (const [status, reloads] of [[404, 1], [403, 0], [502, 0]] as const) {
            const restore = vi.fn().mockRejectedValue(httpError(status, 'причина'));
            const { deps, controller } = setup([makeInvoice()], { restore });
            await controller.run('restore', makeInvoice());
            expect(deps.reload).toHaveBeenCalledTimes(reloads);
        }
    });

    it('сетевая ошибка: русский текст в тосте', async () => {
        const cancel = vi.fn().mockRejectedValue(Object.assign(new Error('Network Error'), { isAxiosError: true }));
        const { deps, controller } = setup([makeInvoice()], { cancel });
        await controller.run('cancel', makeInvoice());
        expect(deps.notify.error.mock.calls[0]?.[1]).not.toMatch(/Network/);
    });
});
