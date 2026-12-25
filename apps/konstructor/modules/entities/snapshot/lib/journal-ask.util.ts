/** Журнал сделки, который экран уже читает сам. */
export interface LoadedJournalState<T> {
    status: 'loading' | 'ready' | 'error';
    items: readonly T[];
    /** Сделка, чьи счета лежат в `items`; null — счета этой загрузки ещё не пришли */
    scope: { domain: string; dealId: number } | null;
}

export interface JournalAskInput<T> {
    /** Экран хочет знать владельца номера (КП — только с главной строкой) */
    enabled: boolean;
    /** Номер, о котором стоит спросить журнал (selectJournalInvoiceNumber); null — незачем или рано */
    number: string | null;
    domain: string | null;
    dealId: number | null;
    /** Сделка, по которой журнал на этом входе уже применён */
    askedKey: string | null;
    /** Журнал экрана; нет — хук запрашивает его сам */
    loaded?: LoadedJournalState<T>;
}

/** Что делать сейчас: запросить журнал (`items: null`) или применить счета экрана. */
export interface JournalAskStep<T> {
    key: string;
    items: readonly T[] | null;
}

/**
 * Решение «спрашивать журнал или нет» на входе на экран: один раз по сделке.
 * Счета экрана годятся, только когда это загрузка именно этой сделки: после
 * смены сделки прежний список не применяется и вход не считается отработанным.
 * null — ничего не делать (рано, незачем или уже сделано).
 */
export const journalAskStep = <T>({ enabled, number, domain, dealId, askedKey, loaded }: JournalAskInput<T>): JournalAskStep<T> | null => {
    if (!enabled || !number || !domain || !dealId) return null;
    const key = `${domain}:${dealId}`;
    if (askedKey === key) return null;
    if (!loaded) return { key, items: null };
    const isThisDeal = loaded.status === 'ready' && loaded.scope?.domain === domain && loaded.scope.dealId === dealId;
    return isThisDeal ? { key, items: loaded.items } : null;
};
