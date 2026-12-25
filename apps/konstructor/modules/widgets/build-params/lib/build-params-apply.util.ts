import type { Catalog, MainRefs, SupplyKind } from '@/modules/entities/catalog';
import {
    alignSetToLead,
    buildMainRowWithRefs,
    leadGarantRow,
    replaceClientRegionInRow,
    replaceClientRegionInSet,
    setChangeNotice,
    type KRow,
    type RowSet,
    type RowSetContext,
    type SetRowsChangeOk,
} from '@/modules/entities/row-set';

export interface BuildParamsApplyInput {
    catalog: Catalog;
    context: RowSetContext;
    general: RowSet;
    mainRow: KRow | null;
    regionCode: string;
    /** Вид доступа черновика: на него переводятся все товары основного набора */
    supplyKind: SupplyKind;
    refs: MainRefs;
}

export type BuildParamsApply =
    | { ok: true; mainKey: string; change: SetRowsChangeOk }
    /** message null: у комбинации нет цены (кнопка «Далее» о ней и так молчит) */
    | { ok: false; message: string | null };

/**
 * «Далее» шага «Параметры» без стора (решение владельца 25.12.2026: вид
 * доступа и договор общие для основного набора): главная строка под новые
 * рефы и регион (buildMainRowWithRefs), затем набор выравнивается по ней
 * (alignSetToLead): каждый товар, чей вид доступа не совпадает с видом
 * черновика, переводится на него с тем же или ближайшим числом ОД, договор
 * подбирается общий, количество — по правилу смены договора. Без главной
 * строки (старая сборка) вид — вид черновика, новый главный получает
 * количество набора и встаёт первым (upsertRow). Наборы для сравнения не
 * трогаются. Составы уже на новом регионе клиента: setContext перед записью
 * перенесёт регион в составах стора, а строки отсюда не должны вернуть туда
 * прежний.
 */
export const planBuildParamsApply = ({
    catalog,
    context,
    general,
    mainRow,
    regionCode,
    supplyKind,
    refs,
}: BuildParamsApplyInput): BuildParamsApply => {
    const nextContext = { ...context, regionCode };
    const previousRegion = context.regionCode;
    const base = mainRow && previousRegion ? replaceClientRegionInRow(mainRow, previousRegion, regionCode, catalog) : mainRow;
    const set = previousRegion ? replaceClientRegionInSet(general, previousRegion, regionCode, catalog) : general;
    // старая сборка без главного товара: у нового главного количество набора (как у нового товара мастера)
    const setQuantity = base ? undefined : leadGarantRow(set)?.price.quantity;
    const build = (contractCode: string) =>
        buildMainRowWithRefs(catalog, nextContext, base, { ...refs, contractCode }, setQuantity);
    const result = alignSetToLead(catalog, nextContext, set, { before: base, refs, build }, supplyKind);
    return result.ok ? { ok: true, mainKey: result.leadKey, change: result } : result;
};

/** Сообщение после «Далее»: вид доступа и договор у всех товаров основного набора. null — сообщать нечего */
export const buildParamsChangeNotice = (catalog: Catalog, general: RowSet, change: SetRowsChangeOk): string | null =>
    setChangeNotice(catalog, general, change, 'params');
