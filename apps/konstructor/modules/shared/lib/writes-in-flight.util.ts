import { settleWithin } from './settle-within.util';

/**
 * Записи в Битрикс, которые ещё идут: документ дожидается их, прежде чем брать
 * значения со страницы или уводить с неё. Дольше `waitMs` зависший Битрикс
 * документ не держит.
 */
export const createWritesInFlight = (waitMs: number) => {
    const writes = new Set<Promise<unknown>>();

    /** Запись пошла; вызвавший получает её же результат. */
    const track = <T>(write: Promise<T>): Promise<T> => {
        const done = () => {
            writes.delete(write);
        };
        writes.add(write);
        write.then(done, done);
        return write;
    };

    /** Дождаться записей, которые идут сейчас; чем они кончились, знает тот, кто их начал. */
    const settle = async (): Promise<void> => {
        if (writes.size) await settleWithin(Promise.allSettled([...writes]), waitMs);
    };

    return { track, settle };
};
