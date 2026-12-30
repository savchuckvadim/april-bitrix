import type { ContractTermPlan } from './contract-term-plan.util';

const round2 = (value: number): number => Math.round(value * 100) / 100;

const sumOf = (plans: readonly ContractTermPlan[], valueOf: (plan: ContractTermPlan) => number): number =>
    round2(plans.reduce((sum, plan) => sum + valueOf(plan), 0));

/** Сколько стоит договор по своему плану: у лицензии и абонемента цена всего срока, у услуг месяц × срок. */
export const contractCostOf = (plan: ContractTermPlan): number | null =>
    plan.variant === 'product-term' ? plan.fullSum : plan.total;

/**
 * План общего договора из планов вариантов: суммы складываются, как на бэке;
 * срок, даты и поставщик у вариантов одни и берутся у первого. Число лицензий у
 * вариантов своё, цена месяца за штуку общей не бывает: месяц общего договора
 * считается от всей его стоимости. Варианта без плана или вариантов нет — null.
 */
export const mergeContractTermPlans = (
    plans: ReadonlyArray<ContractTermPlan | null>,
): ContractTermPlan | null => {
    const ready = plans.filter((plan): plan is ContractTermPlan => plan !== null);
    const [first] = ready;
    if (!first || ready.length !== plans.length) return null;
    const fullSum = sumOf(ready, plan => plan.fullSum);
    const monthSum =
        first.contractKind === 'lic' && first.months
            ? round2(fullSum / first.months)
            : sumOf(ready, plan => plan.monthSum);
    return {
        ...first,
        count: 1,
        monthSum,
        total: first.months === null ? null : round2(monthSum * first.months),
        fullSum,
    };
};
