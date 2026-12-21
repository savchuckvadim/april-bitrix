import { requestErrorStatus } from '@/modules/shared/lib/request-error.util';

/** Ключ одного нажатия «Выставить» и отпечаток тела, с которым он ушёл. */
export interface OperationSlot {
    id: string;
    fingerprint: string;
}

/** Поля, которые адаптер документов ставит текущим временем: на содержание счёта они не влияют. */
const VOLATILE_KEYS = new Set(['created_at', 'updated_at']);

/**
 * Отпечаток тела запроса без самого ключа и без полей-часов (`created_at` договора
 * строится заново при каждой сборке): по нему видно, что повторяется та же отправка.
 */
export const requestFingerprint = (body: object): string =>
    JSON.stringify({ ...body, operationId: undefined }, (key, value: unknown) =>
        VOLATILE_KEYS.has(key) ? undefined : value,
    );

/**
 * Повтор с тем же ключом безопасен: сеть оборвалась, сервер ответил 5xx или 409
 * («первый запрос ещё в работе»). Сервер мог выдать счёт, а ответ потерялся:
 * повтор вернёт тот же счёт, второй не выдастся. Отказы 4xx ключ сжигают.
 */
export const isRetryableFailure = (error: unknown): boolean => {
    const status = requestErrorStatus(error);
    return status === null || status === 409 || status >= 500;
};

/**
 * Ключ для нажатия. Прошлая отправка оборвалась и тело то же — ключ прежний;
 * иначе новый. `previous` — слот прошлой неудачной отправки.
 */
export const pickOperationSlot = (
    previous: OperationSlot | null,
    fingerprint: string,
    makeId: () => string,
): OperationSlot =>
    previous && previous.fingerprint === fingerprint ? previous : { id: makeId(), fingerprint };
