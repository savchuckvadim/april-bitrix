import type { DealWriteResult } from './deal-write-status.util';

/** Ответ ручки статуса, по которому видно новую сделку. */
export interface DealAppearanceStatus {
    /** Номер сделки; null — Битрикс её ещё не создал */
    dealId?: number | null;
    /** Ждать больше нечего */
    done: boolean;
    /** Последняя ошибка создания */
    error: string | null;
    result?: DealWriteResult | null;
}

/** Чем кончилось ожидание новой сделки. */
export type DealAppearance =
    /** isSuperseded — в сделку уже легло более позднее сохранение */
    | { kind: 'appeared'; dealId: number; isSuperseded?: boolean }
    | { kind: 'failed'; reason: string | null }
    /** За отведённое время номера нет: создание идёт дальше само */
    | { kind: 'pending' };

export interface DealAppearancePollOptions {
    /** Пауза перед опросом с этим номером (с нуля) */
    pauseMs: (attempt: number) => number;
    maxAttempts: number;
    /** После скольких опросов сказать, что Битрикс отвечает медленно */
    slowAfterAttempts: number;
    wait: (ms: number) => Promise<void>;
}

/** Обычно сделка появляется за 1–3 с: первые опросы частые, дальше реже. */
const appearancePauseMs = (attempt: number): number => {
    if (attempt < 10) return 500;
    return attempt < 40 ? 1000 : 3000;
};

/** «Медленно» через 8 с; всего около пятнадцати минут: бэк успевает сделать все попытки. */
export const DEAL_APPEARANCE_POLL: DealAppearancePollOptions = {
    pauseMs: appearancePauseMs,
    maxAttempts: 330,
    slowAfterAttempts: 13,
    wait: ms => new Promise(resolve => setTimeout(resolve, ms)),
};

/**
 * Ждёт номер новой сделки: в статусе задания он появляется раньше, чем
 * допишутся поля и строки. Сбой самого опроса (сеть, 5xx) ответом не считается:
 * задание живёт своей жизнью, спрашиваем снова.
 */
export const waitForDealAppearance = async (
    operationId: string,
    fetchStatus: (operationId: string) => Promise<DealAppearanceStatus>,
    onSlow: () => void,
    options: DealAppearancePollOptions = DEAL_APPEARANCE_POLL,
): Promise<DealAppearance> => {
    for (let attempt = 0; attempt < options.maxAttempts; attempt += 1) {
        if (attempt === options.slowAfterAttempts) onSlow();
        await options.wait(options.pauseMs(attempt));
        try {
            const status = await fetchStatus(operationId);
            if (status.dealId) {
                return { kind: 'appeared', dealId: status.dealId, isSuperseded: status.result?.superseded };
            }
            if (status.done) return { kind: 'failed', reason: status.error };
        } catch {
            // следующий опрос
        }
    }
    return { kind: 'pending' };
};
