import { describe, expect, it, vi } from 'vitest';
import { cachedRequest } from '../cached-request.util';

describe('запрос один раз за вкладку', () => {
    it('повторный заход берёт готовый ответ', async () => {
        const load = vi.fn(() => Promise.resolve(['classic']));
        const get = cachedRequest(load);
        expect(await get()).toEqual(['classic']);
        expect(await get()).toEqual(['classic']);
        expect(load).toHaveBeenCalledTimes(1);
    });

    it('два захода подряд ждут один и тот же запрос', () => {
        const load = vi.fn(() => Promise.resolve(1));
        const get = cachedRequest(load);
        expect(get()).toBe(get());
        expect(load).toHaveBeenCalledTimes(1);
    });

    it('неудача не запоминается: следующий заход идёт в сеть снова', async () => {
        const load = vi
            .fn<() => Promise<string>>()
            .mockRejectedValueOnce(new Error('нет сети'))
            .mockResolvedValueOnce('есть');
        const get = cachedRequest(load);
        await expect(get()).rejects.toThrow('нет сети');
        await expect(get()).resolves.toBe('есть');
    });
});
