import type { ContractTermPlan } from './contract-term-plan.util';

/** Срок суммы услуг, пока даты договора не заданы: год, как в легаси. */
export const DEFAULT_SERVICE_MONTHS = 12;

export interface ContractSums {
    /** Сумма в месяц за единицу товара */
    month: number;
    /** Цена всего количества товара */
    full: number;
    /** Сумма по договору */
    period: number;
    /** За сколько месяцев посчитана period; null — срок уже внутри цены (лицензия, абонемент) */
    periodMonths: number | null;
}

const round2 = (value: number): number => Math.round(value * 100) / 100;

/** Срок договора услуг: у бюджетной организации тот, что уйдёт в договор, у остальных — по датам договора. */
const serviceMonthsOf = (plan: ContractTermPlan): number =>
    (plan.variant === 'budget-service' ? plan.months : plan.datesTerm?.months) ?? DEFAULT_SERVICE_MONTHS;

/**
 * Суммы договора для показа на экране. Берутся из плана срока: по нему же
 * собираются запрос договора и окно подтверждения, поэтому экран и документ
 * не расходятся. Лицензия и абонемент продаются сразу на весь срок, сумма по
 * договору у них — цена всего количества; у услуг это месяц × срок договора.
 */
export const contractSumsOf = (plan: ContractTermPlan): ContractSums => {
    const sums = { month: plan.monthSum, full: plan.fullSum };
    if (plan.variant === 'product-term') return { ...sums, period: plan.fullSum, periodMonths: null };
    const periodMonths = serviceMonthsOf(plan);
    return { ...sums, period: round2(plan.monthSum * periodMonths), periodMonths };
};
