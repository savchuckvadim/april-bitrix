import type { KContract } from '../../../catalog';
import type { RowPrice } from '../../model/types';
import { round2 } from '../round.util';
import { isTaxApplied, TAX_COEFFICIENT } from './tax.util';

/**
 * Цена за период договора (перенос легаси getRowFromProduct,
 * docs/legacy-core.md §6.2): base × durationMonths × tax × discount.
 * Академия «на срок» — деление на monthQuantity пакета, налог по общему правилу.
 */

export interface PeriodPriceInput {
    /** Базовая цена за месяц (или за пакет для академии) */
    monthBase: number;
    contract: KContract;
    withTax: boolean;
    /** Академия «на срок»: цена пакета делится на его monthQuantity */
    academyMonthQuantity?: number | null;
}

export interface PeriodPrice {
    base: number;
    current: number;
    month: number;
}

export const calcPeriodPrice = (input: PeriodPriceInput): PeriodPrice => {
    const { monthBase, contract, withTax, academyMonthQuantity } = input;

    // налог поставщика одинаков для всех строк, включая академию «на срок»;
    // лицензионный договор его не получает (решение владельца 21.12.2026,
    // легаси брало налог у академии только при смене поставщика)
    const tax = isTaxApplied(withTax, contract) ? TAX_COEFFICIENT : 1;
    let base: number;
    if (academyMonthQuantity) {
        // Академия «на срок»: цена пакета × длительность / срок пакета
        base = ((monthBase * contract.durationMonths) / academyMonthQuantity) * tax;
    } else {
        base = monthBase * contract.durationMonths * tax;
    }
    base = round2(base);

    const current = round2(base * contract.discount);
    return {
        base,
        current,
        // Делитель приходит из справочника (contracts.prepayment). Ноль
        // или потерянное значение давали NaN, который тёк в сумму строки
        // и в документы — показываем 0 вместо «не число».
        month:
            contract.durationMonths > 0
                ? round2(base / contract.durationMonths)
                : 0,
    };
};

/**
 * Цена строки за месяц со скидкой: её видит менеджер под ценой и на экране
 * «Договор», она же уходит в документы. `price.month` — цена месяца по прайсу,
 * скидку она не учитывает.
 */
export const currentMonthPrice = (price: Pick<RowPrice, 'current' | 'measure'>): number =>
    round2(price.current / Math.max(price.measure.type, 1));

export const makeRowPrice = (
    period: PeriodPrice,
    contract: KContract,
    quantity = 1,
): RowPrice => ({
    base: period.base,
    current: period.current,
    quantity,
    month: period.month,
    sum: round2(period.current * quantity),
    measure: {
        id: contract.measure.id,
        code: contract.measure.code,
        name: contract.measure.name,
        type: contract.durationMonths,
    },
    discount: {
        percent: contract.discount,
        amount: round2(period.base - period.current),
        current: 'percent',
    },
});
