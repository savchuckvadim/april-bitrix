import { resolveSupply, type Catalog } from '../../catalog';
import { findMainRow } from '../../row-set';
import type { ContractUnit } from './contract-units';
import type { ContractUnitTermPlan } from './select-contract-term-plans';

/**
 * Можно ли собрать варианты комплекта одним договором. Условия общего договора
 * одни на всех: вид договора, число месяцев и вид поставки. Те же правила
 * проверяет бэк (ответ 400), здесь менеджер узнаёт о расхождении до запроса.
 */

/** Условия варианта, которые в общем договоре обязаны совпасть. */
export interface CommonContractTerms {
    title: string;
    contractCode: string;
    contractName: string;
    /** Месяцы из плана срока: те же, что в окне подтверждения и в запросе */
    termMonths: number;
    /** Срок задают даты договора (бюджетный договор услуг), число товара на него не влияет */
    isTermByDates: boolean;
    /** Вид поставки: internet, proxima; поставки нет в каталоге — пусто */
    supplyType: string;
}

const SUPPLY_TYPE_TITLE: Record<string, string> = { internet: 'интернет', proxima: 'проксима' };

/** Условия каждого варианта по его главной строке и плану срока; без них варианта в сравнении нет. */
export const commonContractTermsOf = (
    catalog: Catalog,
    units: readonly ContractUnit[],
    plans: readonly ContractUnitTermPlan[],
): CommonContractTerms[] =>
    units.flatMap(unit => {
        const main = findMainRow(unit.general);
        const contract = main && catalog.contracts.byCode[main.refs.contractCode];
        const plan = plans.find(item => item.key === unit.key)?.plan;
        if (!main || !contract || !plan || plan.months === null) return [];
        return [
            {
                title: unit.title,
                contractCode: contract.code,
                contractName: contract.name,
                termMonths: plan.months,
                isTermByDates: plan.variant === 'budget-service',
                supplyType: resolveSupply(catalog, main.refs.supplyCode)?.type ?? '',
            },
        ];
    });

const isSame = (terms: readonly CommonContractTerms[], valueOf: (item: CommonContractTerms) => string | number) =>
    new Set(terms.map(valueOf)).size <= 1;

const listOf = (terms: readonly CommonContractTerms[], textOf: (item: CommonContractTerms) => string): string =>
    terms.map(item => `«${item.title}» ${textOf(item)}`).join(', ');

/** Как сделать срок общим: даты договора одни на все варианты, количество товара у каждого своё. */
const termAdviceOf = (terms: readonly CommonContractTerms[]): string =>
    terms.some(item => item.isTermByDates)
        ? 'Заполните даты договора: срок станет общим.'
        : 'Для одного договора выберите одинаковое количество.';

/** Что мешает объединить варианты: условия каждого и что сделать; null — всё совпало. */
export const commonContractProblem = (terms: readonly CommonContractTerms[]): string | null => {
    if (!isSame(terms, item => item.contractCode)) {
        return `У вариантов разные виды договора: ${listOf(terms, item => item.contractName)}. Для одного договора выберите одинаковый.`;
    }
    if (!isSame(terms, item => item.termMonths)) {
        return `У вариантов разное число месяцев: ${listOf(terms, item => String(item.termMonths))}. ${termAdviceOf(terms)}`;
    }
    if (!isSame(terms, item => item.supplyType)) {
        return `У вариантов разный вид поставки: ${listOf(terms, item => SUPPLY_TYPE_TITLE[item.supplyType] ?? (item.supplyType || 'не указан'))}. Для одного договора выберите одинаковый.`;
    }
    return null;
};
