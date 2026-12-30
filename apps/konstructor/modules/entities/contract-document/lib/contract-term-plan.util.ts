import type { Catalog, ContractKind } from '../../catalog';
import { docTotalRow, type OfferClientType } from '../../document-payload';
import { findMainRow, type RowSet } from '../../row-set';
import { CONTRACT_DATE_CODES, type ContractDealFieldValues } from '../model/types';
import {
    monthsBetweenDates,
    resolveContractTerm,
    type ContractDatesTerm,
    type ContractTerm,
} from './contract-months.util';

/**
 * План срока и сумм договора: что менеджер подтверждает в окне перед
 * формированием и какое число месяцев уходит в запрос (`contractMonths`).
 * Чистая функция без стора; тексты окна собирает feature contract-confirm.
 *
 * Три варианта по виду договора и типу клиента:
 *  budget-service — бюджетная организация и договор услуг (Интернет, Проксима):
 *    срок по датам договора, иначе по полю формы, иначе по количеству товара,
 *    общая стоимость = сумма в месяц за единицу × срок;
 *  product-term — лицензия или абонемент: срок задаёт сам товар (см.
 *    productTermOf), даты на него не влияют;
 *  advance — остальные случаи (коммерческие, ИП, физлица): аванс по
 *    количеству товара.
 */

export type ContractTermVariant = 'budget-service' | 'product-term' | 'advance';

/** Поставщик, от которого зависит НДС в документах. */
export interface ContractTermProvider {
    name: string;
    withTax: boolean;
}

export interface ContractTermPlanInput {
    catalog: Catalog;
    /** Общий набор договора: живой или набор варианта */
    general: RowSet;
    clientType: OfferClientType;
    /** Поля сделки по pbx-коду: даты договора */
    dealFields: ContractDealFieldValues;
    /** Поле формы договора «Количество месяцев действия договора»; null — поля в форме нет */
    formMonths: string | null;
    provider: ContractTermProvider | null;
}

export interface ContractTermPlan {
    variant: ContractTermVariant;
    contractKind: ContractKind;
    /** Выбранное число месяцев: уходит в запрос; null — определить срок нельзя */
    months: number | null;
    /** Расчёт срока бюджетного договора услуг (variant = budget-service) */
    term: ContractTerm | null;
    /** Срок по датам договора, если они заданы верно; у лицензии сверяется со сроком товара */
    datesTerm: ContractDatesTerm | null;
    /** Даты договора на момент расчёта, `yyyy-MM-dd` */
    start: string;
    end: string;
    /** Количество главной строки */
    quantity: number;
    /** Сколько единиц товара действует одновременно: число лицензий на срок, у остальных договоров 1 */
    count: number;
    /** Сумма в месяц за единицу: цена единицы всех строк договора, пересчитанная на месяц */
    monthSum: number;
    /** monthSum × months (общая стоимость договора бюджетника, аванс остальных); null без срока */
    total: number | null;
    /** Цена всего количества товара: предоплата услуг, полная цена лицензий и абонементов */
    fullSum: number;
    /** Значение поля формы договора со сроком; null — поля в форме нет */
    formMonths: string | null;
    provider: ContractTermProvider | null;
}

const round2 = (value: number): number => Math.round(value * 100) / 100;

const variantOf = (kind: ContractKind, clientType: OfferClientType): ContractTermVariant => {
    if (kind === 'lic' || kind === 'abon') return 'product-term';
    return kind === 'service' && clientType === 'org_state' ? 'budget-service' : 'advance';
};

/**
 * На какой срок куплен товар, правило то же, что на бэке (productTermOf).
 * Лицензии на срок действуют одновременно: срок остаётся один, растёт их число.
 * Услуги и абонементы идут подряд: два абонемента на полгода дают год.
 * Помесячная лицензия одна, её количество и есть месяцы.
 */
const productTermOf = (
    kind: ContractKind,
    quantity: number,
    durationMonths: number,
): Pick<ContractTermPlan, 'count'> & { months: number } =>
    kind === 'lic' && durationMonths > 1
        ? { count: quantity, months: durationMonths }
        : { count: 1, months: quantity * durationMonths };

/** Число месяцев для запроса по варианту плана; нет подходящего источника — null. */
const termOf = (
    variant: ContractTermVariant,
    term: ContractTerm | null,
    productMonths: number,
): number | null => {
    if (variant === 'budget-service') return term?.months ?? null;
    const rounded = Math.round(productMonths);
    return Number.isFinite(rounded) && rounded >= 1 ? rounded : null;
};

/**
 * План срока и сумм по общему набору. Нет главной строки или её договора в
 * каталоге — null. Цена единицы — строка «Итого» документа: сумма цен всех
 * строк за одну единицу (количество не умножает), ручная цена итога набора
 * учитывается, как в самом договоре.
 */
export const buildContractTermPlan = (input: ContractTermPlanInput): ContractTermPlan | null => {
    const main = findMainRow(input.general);
    const contract = main ? input.catalog.contracts.byCode[main.refs.contractCode] : undefined;
    if (!main || !contract) return null;

    const variant = variantOf(contract.kind, input.clientType);
    const quantity = main.price.quantity;
    const product = productTermOf(contract.kind, quantity, contract.durationMonths);
    const start = input.dealFields[CONTRACT_DATE_CODES.start] ?? '';
    const end = input.dealFields[CONTRACT_DATE_CODES.end] ?? '';

    const totalPrice = docTotalRow(input.general, main).price;
    const monthSum = round2(totalPrice.current / Math.max(contract.durationMonths, 1));

    const term =
        variant === 'budget-service'
            ? resolveContractTerm({ start, end, formMonths: input.formMonths, quantityMonths: product.months })
            : null;
    const months = termOf(variant, term, product.months);

    return {
        variant,
        contractKind: contract.kind,
        months,
        term,
        datesTerm: monthsBetweenDates(start, end),
        start,
        end,
        quantity,
        count: product.count,
        monthSum,
        total: months === null ? null : round2(monthSum * months),
        fullSum: round2(totalPrice.sum),
        formMonths: input.formMonths,
        provider: input.provider,
    };
};
