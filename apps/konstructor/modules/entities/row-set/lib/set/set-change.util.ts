import type { SupplyKind } from '../../../catalog';
import type { KRow, RowSet } from '../../model/types';

/** Товар сменил договор: что стало с набором */
export interface RowContractChange {
    /** Новый договор товара и всего набора */
    code: string;
    /** Договор (и количество по его правилу) сменился и у других товаров Гаранта набора */
    setWide: boolean;
    /** У кого-то из товаров количество стало другим (переход на многомесячный договор) */
    quantityReset: boolean;
}

/** Вид доступа набора сменился: другие товары переведены на него */
export interface SetAccessChange {
    kind: SupplyKind;
    /** Товары, у которых число ОД стало другим: поставки с прежним числом у этого вида нет */
    odChanged: KRow[];
}

export interface SetRowsChangeOk {
    ok: true;
    setId: string;
    /** Строки к записи одним действием (upsertSetRows): товар первым, затем остальные товары набора */
    rows: KRow[];
    /** null: договор товара прежний */
    contract: RowContractChange | null;
    /** Договор взят запасной, общий для всех товаров (цепочка сброса ведущего подошла не всем) */
    commonContract?: boolean;
    /** null или нет: вид доступа других товаров не менялся */
    access?: SetAccessChange | null;
    /**
     * Выравнивание по ведущему (alignSetToLead): количество в наборе общее, у
     * этих товаров (кроме ведущего) оно стало количеством ведущего; null или
     * нет — ни у кого не менялось.
     */
    quantityAligned?: { quantity: number; rows: KRow[] } | null;
}

export type SetRowsChange =
    | SetRowsChangeOk
    /** Набор остаётся прежним целиком; message — «Договор общий для набора: …» или «Вид доступа общий для набора: …» */
    | { ok: false; message: string };

/** Что стало с количеством и договором набора после правки (для сообщения) */
export const describeSetContractChange = (set: RowSet, rows: KRow[], ownKey: string, code: string): RowContractChange => ({
    code,
    setWide: rows.some(item => item.key !== ownKey),
    quantityReset: rows.some(item => {
        const before = set.rows.find(old => old.key === item.key);
        return before !== undefined && before.price.quantity !== item.price.quantity;
    }),
});
