import type { PayLinkError } from './invoice-pay-link.util';

/** Исход выдачи по одному счёту: окно другого счёта его не видит. */
export interface PayLinkInvoiceState {
    submitting: boolean;
    error: PayLinkError | null;
    warnings: readonly string[];
}

export type PayLinkStates = Readonly<Record<string, PayLinkInvoiceState>>;

export const IDLE_PAY_LINK_STATE: PayLinkInvoiceState = { submitting: false, error: null, warnings: [] };

/** Состояние счёта; счёта нет в наборе или id пуст, значит выдачи не было. */
export const payLinkStateOf = (states: PayLinkStates, id: string | null): PayLinkInvoiceState =>
    (id ? states[id] : undefined) ?? IDLE_PAY_LINK_STATE;

/** Состояние одного счёта меняется, остальные остаются как были. */
export const setPayLinkState = (
    states: PayLinkStates,
    id: string,
    next: PayLinkInvoiceState,
): PayLinkStates => ({ ...states, [id]: next });

/** Окно открыто заново: прежние ошибка и предупреждения счёта забываются, идущий запрос не трогается. */
export const clearPayLinkState = (states: PayLinkStates, id: string): PayLinkStates => {
    const state = states[id];
    if (!state || state.submitting) return states;
    const rest = { ...states };
    delete rest[id];
    return rest;
};

/** Счета, по которым выдача идёт сейчас. */
export const submittingPayLinkIds = (states: PayLinkStates): Set<string> =>
    new Set(Object.keys(states).filter(id => states[id]?.submitting));
