// прямым путём: баррель поставщика тянет его thunk'и, здесь нужна одна очередь
import { createLatestWriteQueue } from '../../provider/lib/latest-write-queue.util';

export interface SnapshotSaveOptions {
    /** Что нужно выяснить до отправки; null — отправить сразу */
    ready?: Promise<void> | null;
    /** Какая запись сделки: у каждого периода сервисного отдела своя */
    recordKey?: string;
    /**
     * Отпечаток тела, снимается прямо перед отправкой. Сохранение дождалось
     * запроса этой записи в полёте, и тело совпало с тем, что тот записал, —
     * запрос не уходит.
     */
    fingerprint?: () => string;
}

/** Ожидающее сохранение записи: новое такое же заменяет его. */
interface PendingSave {
    promise: Promise<void>;
}

/**
 * Порядок записей слепка одной сделки. Пишут двое: `save` кладёт сборку
 * целиком, `amend` дописывает поле в запись, прочитанную с сервера. Наложись
 * они друг на друга, прочитанная раньше сборка легла бы поверх новой.
 *
 * Сохранения одной записи (`recordKey`) идут строго по одному: следующее ждёт
 * ответа на запрос в полёте и только потом уходит. Бэк пишет слепок «найти,
 * иначе создать» без блокировки, и два одновременных запроса новой сделки
 * завели бы две строки. Из ожидающих уходит последнее (прежние отдают его
 * результат): иначе старая сборка легла бы поверх новой. Сохранение дождалось
 * запроса в полёте, и его тело совпало с тем, что тот записал (`fingerprint`), —
 * запрос пропускается, сохранение отдаёт успех. Без конкуренции сохранение
 * уходит сразу, в том же тике, и отпечатки не сверяет: запись на сервере могли
 * поменять другая вкладка или переинициализация. Сбой записи отпечаток забывает.
 *
 * Дописывание ждёт сохранения в пути и перечитывает запись, если за время
 * чтения началось новое. Сохранение ждёт только запрос дописывания, который
 * уже ушёл: сам этот запрос никого не ждёт, поэтому взаимной блокировки нет.
 * Дописывание меняет запись на сервере: записанные отпечатки после него не в
 * счёт. Чтение и запись дописывания, как и сохранение, обязаны иметь свой предел
 * ожидания (SnapshotHelper): зависший запрос держал бы очередь и сохранения.
 * Из нескольких ожидающих дописываний выполняется последнее.
 *
 * Сохранению бывает нужно сначала кое-что выяснить (`ready`): за это время его
 * может сменить новое, тогда уйдёт только новое. У периодов сервисного отдела
 * записи разные (`recordKey`), друг друга они не ждут и не заменяют. `ready` не
 * должен ждать сохранений, которые ещё не ушли.
 */
export const createSnapshotWrites = () => {
    const enqueueAmend = createLatestWriteQueue();
    const saves = new Set<Promise<unknown>>();
    let savesStarted = 0;
    let amendRequest: Promise<void> | null = null;
    /** Последнее сохранение каждой записи: прежние ему уступают */
    const latestSaves = new Map<string, PendingSave>();
    /** Запрос сохранения в полёте у каждой записи */
    const inFlight = new Map<string, Promise<void>>();
    /** Отпечаток тела, которое записал последний законченный запрос записи */
    const written = new Map<string, string>();

    const send = (request: () => Promise<void>): Promise<void> => {
        savesStarted += 1;
        const run = amendRequest ? amendRequest.then(request, request) : request();
        const done = () => {
            saves.delete(run);
        };
        saves.add(run);
        run.then(done, done);
        return run;
    };

    const save = (
        request: () => Promise<void>,
        { ready = null, recordKey = '', fingerprint }: SnapshotSaveOptions = {},
    ): Promise<void> => {
        const entry: PendingSave = { promise: Promise.resolve() };
        latestSaves.set(recordKey, entry);
        const newer = (): Promise<void> | null => {
            const latest = latestSaves.get(recordKey);
            return latest && latest !== entry ? latest.promise : null;
        };

        const sendLatest = async (): Promise<void> => {
            let waited = false;
            // запрос этой записи в полёте: ждём ответа, за это время могли начать новое
            for (let flying = inFlight.get(recordKey); flying; flying = inFlight.get(recordKey)) {
                waited = true;
                await flying.catch(() => undefined);
                const replaced = newer();
                if (replaced) return replaced;
            }
            const replaced = newer();
            if (replaced) return replaced;
            const print = fingerprint?.();
            // дождались запроса, и он записал то же тело — второй раз не шлём
            if (waited && print !== undefined && written.get(recordKey) === print) return;

            const sending = send(request).then(
                () => {
                    if (print === undefined) written.delete(recordKey);
                    else written.set(recordKey, print);
                },
                (error: unknown) => {
                    written.delete(recordKey);
                    throw error;
                },
            );
            inFlight.set(recordKey, sending);
            const clear = () => {
                if (inFlight.get(recordKey) === sending) inFlight.delete(recordKey);
            };
            sending.then(clear, clear);
            return sending;
        };

        entry.promise = ready ? ready.then(sendLatest) : sendLatest();
        return entry.promise;
    };

    /** `write` вернул null — дописывать нечего. */
    const amend = async <T>(read: () => Promise<T>, write: (record: T) => Promise<void> | null): Promise<void> => {
        await enqueueAmend(async () => {
            let record: T;
            let savesBeforeRead: number;
            do {
                while (saves.size) await Promise.allSettled([...saves]);
                savesBeforeRead = savesStarted;
                record = await read();
            } while (savesBeforeRead !== savesStarted);

            amendRequest = write(record);
            try {
                await amendRequest;
            } finally {
                amendRequest = null;
                // запись на сервере теперь другая: то же тело сохранения снова нужно отправить
                written.clear();
            }
        });
    };

    return { save, amend };
};

const writesByDeal = new Map<string, ReturnType<typeof createSnapshotWrites>>();

/** Записи слепка этой сделки: у каждой сделки свой порядок, чужие её не ждут. */
export const snapshotWritesOf = (domain: string, dealId: number): ReturnType<typeof createSnapshotWrites> => {
    const key = `${domain}:${dealId}`;
    const existing = writesByDeal.get(key);
    if (existing) return existing;
    const created = createSnapshotWrites();
    writesByDeal.set(key, created);
    return created;
};
