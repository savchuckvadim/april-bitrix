import type { BitrixBaseApi } from '../base/bitrix-base-api';

/**
 * Очередь отправок batch для методов самого пакета.
 *
 * `cmdBatch` — общее мутируемое поле `BitrixBaseApi`: два наполнения подряд до
 * отправки перемешают команды, а упавший `callBatch` оставляет свои ключи, и
 * `addCmdBatchType` потом не перезаписывает существующий ключ. Метод пакета,
 * который сам собирает батч (`contact.listByIds`), обязан быть вежливым
 * соседом: отправки строго по одной, `fill` наполняет синхронно, а при
 * падении отправки вычищает ключи, которые добавил сам.
 *
 * Очередь общая для всех таких методов пакета. Код приложения, который
 * наполняет `cmdBatch` напрямую (`bitrix.batch.*` + `api.callBatch()`), в неё
 * не входит и по-прежнему отвечает за свою очередь сам.
 */
type BatchApi = Pick<BitrixBaseApi, 'getCmdBatch' | 'callBatch'>;

let sendQueue: Promise<unknown> = Promise.resolve();

/**
 * Наполнить `cmdBatch` и отправить одним `callBatch`.
 *
 * `fill` синхронно добавляет команды и возвращает их число (0 — в сеть не
 * ходим). Ответ — сырой результат `callBatch` (форму транспорта разбирает
 * `flattenBatchResults`).
 */
export const runExclusiveBatch = (
    api: BatchApi,
    fill: () => number,
): Promise<unknown> => {
    const task = sendQueue.then(async () => {
        const alive = api.getCmdBatch();
        const before = new Set(Object.keys(alive));
        if (fill() <= 0) return {};
        try {
            return await api.callBatch();
        } catch (error) {
            // свои ключи — те, что появились после fill; чужие не трогаем
            for (const key of Object.keys(alive)) {
                if (!before.has(key)) delete alive[key];
            }
            throw error;
        }
    });

    // следующая отправка ждёт эту; ошибка отправки в цепочку не попадает
    sendQueue = task.then(
        (): void => undefined,
        (): void => undefined,
    );

    return task;
};
