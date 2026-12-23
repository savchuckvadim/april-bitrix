import { Bitrix } from '@bitrix/index';
import type { IBXUser } from '@bitrix/domain/interfaces/bitrix.interface';

/** Поля подписи документа: имя, должность, почта, телефоны. */
const ASSIGNEE_SELECT = [
    'ID',
    'NAME',
    'LAST_NAME',
    'SECOND_NAME',
    'WORK_POSITION',
    'EMAIL',
    'WORK_PHONE',
    'PERSONAL_MOBILE',
];

/** Повторы чтения ответственного перед формированием документа. */
export const ASSIGNEE_READ_RETRIES = 2;

/** Пауза перед повтором растёт с номером попытки: 400, 800 мс. */
const ASSIGNEE_RETRY_DELAY_MS = 400;

/** Чтения в пути по ID: второй вызывающий ждёт тот же запрос и своего не шлёт. */
const inFlight = new Map<number, Promise<IBXUser | null>>();

const readOnce = async (userId: number): Promise<IBXUser | null> => {
    try {
        const [user] = await Bitrix.getService().user.getByIds([userId], ASSIGNEE_SELECT);
        return user ?? null;
    } catch (error) {
        console.warn(`deal: ответственный ${userId} не прочитался`, error);
        return null;
    }
};

/**
 * Сотрудник по ID (user.get): ответственный сделки для подписи документов,
 * «Менеджер ОП» для отчёта о поставке. Не прочитался — null. Пока чтение
 * идёт, повторный вызов с тем же ID получает тот же запрос.
 */
export const readAssignee = (userId: number): Promise<IBXUser | null> => {
    const pending = inFlight.get(userId);
    if (pending) return pending;
    const read = readOnce(userId).finally(() => inFlight.delete(userId));
    inFlight.set(userId, read);
    return read;
};

const pause = (ms: number): Promise<void> => new Promise(resolve => setTimeout(resolve, ms));

export interface AssigneeRetryOptions {
    retries?: number;
    delayMs?: number;
}

/**
 * Ответственный перед формированием документа: первая попытка присоединяется
 * к чтению в пути (оно идёт со старта приложения), затем до `retries` повторов
 * с паузой. Так и не прочитался — null.
 */
export const readAssigneeWithRetry = async (
    userId: number,
    { retries = ASSIGNEE_READ_RETRIES, delayMs = ASSIGNEE_RETRY_DELAY_MS }: AssigneeRetryOptions = {},
): Promise<IBXUser | null> => {
    for (let attempt = 0; attempt <= retries; attempt += 1) {
        if (attempt > 0 && delayMs > 0) await pause(delayMs * attempt);
        const user = await readAssignee(userId);
        if (user) return user;
    }
    return null;
};
