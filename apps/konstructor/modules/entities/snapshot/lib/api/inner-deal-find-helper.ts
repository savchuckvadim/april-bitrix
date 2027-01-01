import { getKonstructorDeal } from '@workspace/nest-konstructor-api';

type InnerDealApi = ReturnType<typeof getKonstructorDeal>;
type FindParams = Parameters<InnerDealApi['innerDealFind']>[0];
type FindResult = Awaited<ReturnType<InnerDealApi['innerDealFind']>>;

/** Запрос в пути и когда он ушёл. */
interface PendingFind {
    request: Promise<FindResult>;
    startedAt: number;
}

/** Дольше этого ответа общий запрос не ждут: похоже, он завис, и повтор идёт своим. */
const SHARED_FOR_MS = 10_000;

const inFlight = new Map<string, PendingFind>();

const keyOf = (params: FindParams): string =>
    `${params.domain}:${params.dealId}:${params.serviceSmartId ?? ''}`;

/**
 * Запись сделки по домену и номеру. На входе её спрашивают двое разом —
 * восстановление слепка и настройки вариантов: пока первый запрос в пути,
 * второй такой же к нему присоединяется. Ответ не запоминается: следующий
 * запрос после ответа идёт на сервер, так что устареть тут нечему. К зависшему
 * не присоединяются: иначе повторная загрузка ждала бы тот же запрос.
 */
export const findInnerDeal = (params: FindParams): Promise<FindResult> => {
    const key = keyOf(params);
    const pending = inFlight.get(key);
    if (pending && Date.now() - pending.startedAt < SHARED_FOR_MS) return pending.request;

    const request = getKonstructorDeal()
        .innerDealFind(params)
        .finally(() => {
            if (inFlight.get(key)?.request === request) inFlight.delete(key);
        });
    inFlight.set(key, { request, startedAt: Date.now() });
    return request;
};
