import { describe, expect, it, vi } from 'vitest';
import { createInvoicesLoader } from '../invoices-loader';
import { makeInvoice } from './fixtures';

const scope = { domain: 'portal.test', dealId: 37844 };

/** Запрос, ответ которого отдаёт тест: позволяет ответить позже и в любом порядке. */
const deferred = <T>() => {
    let resolve!: (value: T) => void;
    let reject!: (reason: unknown) => void;
    const promise = new Promise<T>((ok, fail) => {
        resolve = ok;
        reject = fail;
    });
    return { promise, resolve, reject };
};

describe('createInvoicesLoader', () => {
    it('отдаёт список одним запросом', async () => {
        const items = [makeInvoice()];
        const list = vi.fn().mockResolvedValue(items);
        const onLoaded = vi.fn();
        await createInvoicesLoader({ api: { list }, scope, onLoaded, onFailed: vi.fn() }).load();
        expect(list).toHaveBeenCalledTimes(1);
        expect(list).toHaveBeenCalledWith(scope);
        expect(onLoaded).toHaveBeenCalledWith(items);
    });

    it('поздний ответ после ухода с вкладки отбрасывается', async () => {
        const pending = deferred<ReturnType<typeof makeInvoice>[]>();
        const onLoaded = vi.fn();
        const loader = createInvoicesLoader({
            api: { list: () => pending.promise },
            scope,
            onLoaded,
            onFailed: vi.fn(),
        });
        const loading = loader.load();
        loader.dispose();
        pending.resolve([makeInvoice()]);
        await loading;
        expect(onLoaded).not.toHaveBeenCalled();
    });

    it('побеждает последний запрос: ответ первого, пришедший позже, не затирает второй', async () => {
        const first = deferred<ReturnType<typeof makeInvoice>[]>();
        const second = deferred<ReturnType<typeof makeInvoice>[]>();
        const list = vi.fn().mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise);
        const onLoaded = vi.fn();
        const loader = createInvoicesLoader({ api: { list }, scope, onLoaded, onFailed: vi.fn() });
        const one = loader.load();
        const two = loader.load();
        const fresh = [makeInvoice({ id: 'fresh' })];
        second.resolve(fresh);
        first.resolve([makeInvoice({ id: 'old' })]);
        await Promise.all([one, two]);
        expect(onLoaded).toHaveBeenCalledTimes(1);
        expect(onLoaded).toHaveBeenCalledWith(fresh);
    });

    it('ошибка: русский текст, поздняя ошибка после ухода молчит', async () => {
        const onFailed = vi.fn();
        const failing = vi.fn().mockRejectedValue(
            Object.assign(new Error('Network Error'), { isAxiosError: true }),
        );
        const loader = createInvoicesLoader({ api: { list: failing }, scope, onLoaded: vi.fn(), onFailed });
        await loader.load();
        expect(onFailed).toHaveBeenCalledTimes(1);
        expect(onFailed.mock.calls[0]?.[0]).not.toMatch(/Network/);

        const late = deferred<never>();
        const quiet = vi.fn();
        const other = createInvoicesLoader({
            api: { list: () => late.promise },
            scope,
            onLoaded: vi.fn(),
            onFailed: quiet,
        });
        const loading = other.load();
        other.dispose();
        late.reject(new Error('поздно'));
        await loading;
        expect(quiet).not.toHaveBeenCalled();
    });
});
