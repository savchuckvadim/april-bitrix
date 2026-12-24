// прямым путём: баррель поставщика тянет его thunk'и, здесь нужна одна очередь
import { createLatestWriteQueue } from '../../provider/lib/latest-write-queue.util';

export interface SnapshotSaveOptions {
    /** Что нужно выяснить до отправки; null — отправить сразу */
    ready?: Promise<void> | null;
    /** Какая запись сделки: у каждого периода сервисного отдела своя */
    recordKey?: string;
}

/**
 * Порядок записей слепка одной сделки. Пишут двое: `save` кладёт сборку
 * целиком, `amend` дописывает поле в запись, прочитанную с сервера. Наложись
 * они друг на друга, прочитанная раньше сборка легла бы поверх новой.
 *
 * Дописывание ждёт сохранения в пути и перечитывает запись, если за время
 * чтения началось новое. Сохранение ждёт только запрос дописывания, который
 * уже ушёл: сам этот запрос никого не ждёт, поэтому взаимной блокировки нет.
 * Чтение и запись дописывания обязаны иметь свой предел ожидания
 * (SnapshotHelper): зависший запрос держал бы очередь и сохранения.
 * Из нескольких ожидающих дописываний выполняется последнее.
 *
 * Сохранению бывает нужно сначала кое-что выяснить (`ready`). Если за это время
 * началось новое, прежнее не отправляется и отдаёт результат нового: иначе старая
 * сборка легла бы поверх новой. У периодов сервисного отдела записи разные
 * (`recordKey`), друг другу они не уступают. `ready` не должен ждать сохранений,
 * которые ещё не ушли.
 */
export const createSnapshotWrites = () => {
    const enqueueAmend = createLatestWriteQueue();
    const saves = new Set<Promise<unknown>>();
    let savesStarted = 0;
    let amendRequest: Promise<void> | null = null;
    const latestSaves = new Map<string, Promise<void>>();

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
        { ready = null, recordKey = '' }: SnapshotSaveOptions = {},
    ): Promise<void> => {
        const sendLatest = (): Promise<void> => {
            const latest = latestSaves.get(recordKey);
            return latest && latest !== run ? latest : send(request);
        };
        const run: Promise<void> = ready ? ready.then(sendLatest) : send(request);
        latestSaves.set(recordKey, run);
        return run;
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
