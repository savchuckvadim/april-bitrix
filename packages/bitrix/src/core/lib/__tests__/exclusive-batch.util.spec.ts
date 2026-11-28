/**
 * Очередь отправок batch методов пакета: отправки строго по одной, при
 * падении вычищаются только свои ключи.
 */
import { describe, expect, it } from 'vitest';
import { runExclusiveBatch } from '../exclusive-batch.util';

const createApi = (send: (cmds: string[]) => Promise<unknown>) => {
    const cmdBatch: Record<string, string> = {};
    const api = {
        getCmdBatch: () => cmdBatch,
        callBatch: () => send(Object.keys(cmdBatch)),
    };
    return { api, cmdBatch };
};

describe('runExclusiveBatch', () => {
    it('fill вернул 0 — в сеть не ходим', async () => {
        const { api } = createApi(async () => {
            throw new Error('не должно вызываться');
        });
        await expect(runExclusiveBatch(api, () => 0)).resolves.toEqual({});
    });

    it('два наполнения подряд уходят отдельными отправками, команды не мешаются', async () => {
        const sentBatches: string[][] = [];
        const { api, cmdBatch } = createApi(async sent => {
            sentBatches.push(sent);
            // имитация сети: пока батч «в пути», очередь держит второй fill
            await new Promise(resolve => setTimeout(resolve, 5));
            for (const key of sent) delete cmdBatch[key];
            return Object.fromEntries(sent.map(key => [key, [key]]));
        });

        const first = runExclusiveBatch(api, () => {
            cmdBatch.a = 'a';
            cmdBatch.b = 'b';
            return 2;
        });
        const second = runExclusiveBatch(api, () => {
            cmdBatch.c = 'c';
            return 1;
        });

        await expect(first).resolves.toEqual({ a: ['a'], b: ['b'] });
        await expect(second).resolves.toEqual({ c: ['c'] });
        expect(sentBatches).toEqual([['a', 'b'], ['c']]);
    });

    it('падение отправки вычищает свои ключи и оставляет чужие', async () => {
        const { api, cmdBatch } = createApi(async () => {
            throw new Error('сеть');
        });
        cmdBatch.foreign = 'x';

        await expect(
            runExclusiveBatch(api, () => {
                cmdBatch.mine = 'y';
                return 1;
            }),
        ).rejects.toThrow('сеть');

        expect(Object.keys(cmdBatch)).toEqual(['foreign']);
    });

    it('упавшая отправка не ломает очередь для следующей', async () => {
        let attempt = 0;
        const { api, cmdBatch } = createApi(async sent => {
            attempt += 1;
            if (attempt === 1) throw new Error('сеть');
            for (const key of sent) delete cmdBatch[key];
            return { ok: true };
        });

        const failed = runExclusiveBatch(api, () => {
            cmdBatch.one = '1';
            return 1;
        });
        const next = runExclusiveBatch(api, () => {
            cmdBatch.two = '2';
            return 1;
        });

        await expect(failed).rejects.toThrow('сеть');
        await expect(next).resolves.toEqual({ ok: true });
    });
});
