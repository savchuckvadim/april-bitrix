import type { ComplectType, SupplyKind } from '../../catalog/model/types';
import type { Composition } from '../../composition';

/**
 * Черновик шага «Параметры»: регион, линейка, вид доступа. В сторе лежит, только
 * когда его не удалось применить к главной строке, а менеджер ушёл с
 * экспресс-счёта в полный поток: экран параметров полного потока начинает с него.
 */
export interface BuildParamsDraft {
    regionCode: string | null;
    complectType: ComplectType;
    supplyKind: SupplyKind;
}

/**
 * Строка (бывший ProductRowType) и сеты строк.
 * role заменяет легаси-магию `id === 0`:
 *  main — главный товар general-сета (в легаси единственный носитель наполнения),
 *  additional — дополнительный товар в general (в легаси «второй Гарант»),
 *  comparison — строка альтернативного сета («Для сравнения»).
 * composition теперь может быть у ЛЮБОЙ garant-строки.
 */

export type RowRole = 'main' | 'additional' | 'comparison';
export type RowProductType =
    | 'garant'
    | 'lt'
    | 'lt_other'
    | 'consalting'
    | 'star'
    | 'academy';

export interface RowDiscount {
    /** Коэффициент скидки (1 = без скидки, 0.8 = −20%) — легаси precent */
    percent: number;
    /** Скидка в рублях */
    amount: number;
    current: 'percent' | 'amount';
}

export interface RowMeasure {
    id: number;
    code: number;
    name: string;
    /** Длительность договора в месяцах (легаси measure.type: 1|6|12|24) */
    type: number;
}

export interface RowPrice {
    /** Цена без скидки за период (легаси default) */
    base: number;
    /** Цена со скидкой (легаси current) */
    current: number;
    quantity: number;
    /** Цена месяца по прайсу, без скидки; со скидкой — currentMonthPrice */
    month: number;
    /** current × quantity */
    sum: number;
    measure: RowMeasure;
    discount: RowDiscount;
    /**
     * Ориентировочная цена: X-ОД получает прайс ближайшей справочной
     * поставки, точную задаёт менеджер вручную (правка цены снимает признак).
     */
    estimated?: boolean;
}

export interface RowRefs {
    complectCode?: string;
    supplyCode: string;
    contractCode: string;
    /** Код сервиса/пакета для lt/lt_other/consalting/star/academy строк */
    serviceCode?: string;
    /** id пакета LT-other в наполнении (composition.ltOther) — у lt_other строк */
    packetId?: string;
}

export interface RowNames {
    name: string;
    shortName: string;
    alternativeName: string | null;
}

export interface KRow {
    key: string;
    setId: string;
    role: RowRole;
    productType: RowProductType;
    refs: RowRefs;
    /** Наполнение — у garant-строк (у сервисных строк отсутствует) */
    composition?: Composition;
    names: RowNames;
    price: RowPrice;
    /** Бесплатная строка (star при withStar) */
    isFree?: boolean;
    /**
     * Строка не участвует в едином количестве сета (легаси-исключение:
     * академия без monthQuantity живёт со своим количеством)
     */
    quantityLocked?: boolean;
}

export interface RowSet {
    id: string;
    kind: 'general' | 'alternative';
    rows: KRow[];
    /** Свёрнутое отображение (легаси show: 'set') */
    collapsed: boolean;
    /**
     * Ручная правка коммерции total-строки в свёрнутом режиме.
     * Побеждает производный buildTotalRow; сбрасывается при пересборке
     * сета, развороте и смене количества (легаси getTotalFromRows-паритет).
     */
    totalPrice?: RowPrice | null;
}

export const MAX_COMPARISON_SETS = 7;
