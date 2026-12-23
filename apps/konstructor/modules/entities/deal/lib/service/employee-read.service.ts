import { Bitrix } from '@bitrix/index';
import type { IBXUser } from '@bitrix/domain/interfaces/bitrix.interface';

/** Поля подписи документа: имя, должность, почта, телефоны. */
const EMPLOYEE_SELECT = [
    'ID',
    'NAME',
    'LAST_NAME',
    'SECOND_NAME',
    'WORK_POSITION',
    'EMAIL',
    'WORK_PHONE',
    'PERSONAL_MOBILE',
];

/**
 * Итог чтения сотрудника по ID:
 * - `found` — прочитан;
 * - `missing` — Битрикс ответил, сотрудника нет (окончательно, без повторов);
 * - `failed` — сбой запроса (сеть, лимит), можно повторить;
 * - `timeout` — не уложились в общий предел ожидания.
 */
export type EmployeeRead =
    | { kind: 'found'; user: IBXUser }
    | { kind: 'missing' }
    | { kind: 'failed' }
    | { kind: 'timeout' };

/** Повторы чтения после сбоя. */
export const EMPLOYEE_READ_RETRIES = 2;

/** Общий предел ожидания сотрудника от нажатия: документ не висит из-за зависшего user.get. */
export const EMPLOYEE_WAIT_MS = 6000;

/** Пауза перед повтором растёт с номером попытки: 400, 800 мс. */
const EMPLOYEE_RETRY_DELAY_MS = 400;

/** Чтения в пути по ID: второй вызывающий ждёт тот же запрос и своего не шлёт. */
const inFlight = new Map<number, Promise<EmployeeRead>>();

/**
 * Окончательные итоги на сессию (`found` и `missing`): следующий документ не
 * читает того же сотрудника заново. Сбой не запоминается.
 */
const settled = new Map<number, EmployeeRead>();

const readOnce = async (userId: number): Promise<EmployeeRead> => {
    try {
        const [user] = await Bitrix.getService().user.getByIds([userId], EMPLOYEE_SELECT);
        return user ? { kind: 'found', user } : { kind: 'missing' };
    } catch (error) {
        console.warn(`deal: сотрудник ${userId} не прочитался`, error);
        return { kind: 'failed' };
    }
};

/**
 * Сотрудник по ID (user.get): ответственный сделки для подписи документов,
 * «Менеджер ОП» для отчёта о поставке. Одна попытка: окончательный итог берётся
 * из памяти сессии, чтение в пути — общее. `force` — новое чтение поверх
 * запомненного итога («Повторить» в окне подписи).
 */
export const readEmployee = (userId: number, { force = false }: { force?: boolean } = {}): Promise<EmployeeRead> => {
    if (force) settled.delete(userId);
    const known = settled.get(userId);
    if (known) return Promise.resolve(known);
    const pending = inFlight.get(userId);
    if (pending) return pending;
    const read: Promise<EmployeeRead> = readOnce(userId)
        .then(result => {
            if (result.kind === 'found' || result.kind === 'missing') settled.set(userId, result);
            return result;
        })
        .finally(() => {
            // по таймауту запись уже сброшена, а на её месте может быть новое чтение
            if (inFlight.get(userId) === read) inFlight.delete(userId);
        });
    inFlight.set(userId, read);
    return read;
};

const pause = (ms: number): Promise<void> => new Promise(resolve => setTimeout(resolve, ms));

export interface EmployeeReadOptions {
    retries?: number;
    delayMs?: number;
    /** Сколько ещё можно ждать; по истечении — `timeout`, запись чтения в пути сбрасывается */
    timeoutMs?: number;
    /** Первая попытка — новое чтение поверх запомненного итога */
    force?: boolean;
}

/**
 * Сотрудник перед формированием документа: первая попытка присоединяется к
 * чтению в пути, после сбоя — до `retries` повторов с паузой. Пустой ответ
 * окончательный, повторов нет. Всё укладывается в `timeoutMs`: не уложились —
 * `timeout`, запись чтения в пути сбрасывается, и следующий документ читает
 * заново.
 */
export const readEmployeeWithRetry = (
    userId: number,
    {
        retries = EMPLOYEE_READ_RETRIES,
        delayMs = EMPLOYEE_RETRY_DELAY_MS,
        timeoutMs = EMPLOYEE_WAIT_MS,
        force = false,
    }: EmployeeReadOptions = {},
): Promise<EmployeeRead> => {
    let expired = false;
    const attempts = async (): Promise<EmployeeRead> => {
        let result: EmployeeRead = { kind: 'failed' };
        for (let attempt = 0; attempt <= retries; attempt += 1) {
            if (attempt > 0 && delayMs > 0) await pause(delayMs * attempt);
            if (expired) return { kind: 'timeout' };
            result = await readEmployee(userId, { force: force && attempt === 0 });
            if (result.kind !== 'failed') return result;
        }
        return result;
    };
    let timer: ReturnType<typeof setTimeout> | undefined;
    const deadline = new Promise<EmployeeRead>(resolve => {
        timer = setTimeout(
            () => {
                expired = true;
                inFlight.delete(userId);
                resolve({ kind: 'timeout' });
            },
            Math.max(timeoutMs, 0),
        );
    });
    return Promise.race([attempts(), deadline]).finally(() => clearTimeout(timer));
};

/** Забыть чтения в пути и итоги сессии (тесты). */
export const resetEmployeeReads = (): void => {
    inFlight.clear();
    settled.clear();
};
