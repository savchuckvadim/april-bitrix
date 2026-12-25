import {
    filterContractsForSupply,
    resolveSupply,
    supplyForAccessKind,
    supplyKindTitle,
    type Catalog,
    type ComplectType,
    type SupplyKind,
} from '../../../catalog';
import type { KRow, RowSet } from '../../model/types';
import { applyCommercialEdit } from '../price';
import { explainRefsRebuildFailure, rebuildRowWithRefs, refsRebuildFailureOf } from '../row/rebuild-row-refs.util';
import type { SetRowsChangeOk } from './set-change.util';
import { reasonAfterSupply, rowLabelInSet, setContractFailureMessage } from './set-contract-notice.util';
import { contractBlockersAmong, setContractCode } from './set-contract.util';
import { garantRows, upsertRow } from './set-ops.util';
import type { RowSetContext } from './sync-set.util';

/** Ведущий товар набора с новыми рефами (главная строка «Параметров», первый Гарант набора для сравнения) */
export interface LeadAlignInput {
    /** Ведущий до правки; null — его ещё нет (сборка без главной строки) */
    before: KRow | null;
    /** Новые рефы ведущего; договор — по его цепочке сброса */
    refs: { complectCode: string; supplyCode: string; contractCode: string };
    /** Ведущий под договор набора (договор может оказаться запасным, общим для всех) */
    build: (contractCode: string) => KRow | null;
}

export type SetAlignResult =
    | (SetRowsChangeOk & { leadKey: string })
    /** message null: ведущий без прежней версии не собрался (кнопка и так молчит) */
    | { ok: false; message: string | null };

interface Target {
    row: KRow;
    type: ComplectType | null;
    supplyCode: string;
    /** Поставка переведена на вид доступа набора */
    moved: boolean;
}

const fitsAll = (catalog: Catalog, targets: Target[], code: string): boolean =>
    targets.every(
        target =>
            !target.type ||
            filterContractsForSupply(catalog, target.type, target.supplyCode).some(item => item.code === code),
    );

const kindOf = (catalog: Catalog, supplyCode: string): SupplyKind | null =>
    resolveSupply(catalog, supplyCode)?.type ?? null;

/**
 * Что делать товару, который не встаёт в набор. Вид доступа набора меняется
 * (kind против вида ведущего до правки) — убрать товар или оставить прежний
 * вид; вид прежний (старая сделка, товар другого вида не переводится) —
 * убрать товар или сменить его поставку.
 */
const accessFix = (isKindChange: boolean): string =>
    isKindChange
        ? 'Уберите этот товар из набора или оставьте прежний вид доступа'
        : 'Уберите этот товар из набора или смените его поставку';

/**
 * Вид доступа и договор в наборе общие (решение владельца 25.12.2026), их
 * задаёт ведущий товар. Набор выравнивается по нему одним действием:
 * - каждый товар, чей вид доступа не совпадает с kind, переводится на этот
 *   вид с тем же или ближайшим числом ОД (supplyForAccessKind);
 * - договор — цепочка сброса ведущего; подошёл не всем — прежний договор
 *   набора, если он подходит всем, затем помесячный, затем первый общий;
 * - количество в наборе общее: каждый товар получает количество ведущего
 *   после правила смены договора (quantityAfterContractChange у ведущего):
 *   договор ведущего сменился на многомесячный — у всех 1, иначе у всех
 *   количество ведущего.
 * Всё или ничего: у товара нет поставки нужного вида, цены или общего договора —
 * отказ с названием товара. Шаг «Параметры» (kind — вид черновика), смена вида
 * доступа у первого товара набора для сравнения и правка другого товара в
 * старом наборе с товарами разного вида (changedRow: он уже пересобран, набор
 * выравнивается по виду ведущего).
 */
export const alignSetToLead = (
    catalog: Catalog,
    context: RowSetContext,
    set: RowSet,
    lead: LeadAlignInput,
    kind: SupplyKind,
    changedRow?: KRow,
): SetAlignResult => {
    const base = changedRow ? upsertRow(set, changedRow) : set;
    const isKindChange = !lead.before || kindOf(catalog, lead.before.refs.supplyCode) !== kind;
    const fix = accessFix(isKindChange);
    const others = garantRows(base).filter(row => row.key !== lead.before?.key);
    const targets: Target[] = [];
    for (const row of others) {
        const type = catalog.complects.byCode[row.refs.complectCode ?? '']?.type ?? null;
        const supplyCode =
            type && kindOf(catalog, row.refs.supplyCode) !== kind
                ? supplyForAccessKind(catalog, type, row.refs.supplyCode, kind)
                : row.refs.supplyCode;
        if (!supplyCode) {
            return {
                ok: false,
                message: `Вид доступа общий для набора: у ${rowLabelInSet(catalog, base, row)} нет поставки вида «${supplyKindTitle(kind)}». ${fix}`,
            };
        }
        targets.push({ row, type, supplyCode, moved: supplyCode !== row.refs.supplyCode });
    }
    const isAccessMove = targets.some(target => target.moved);

    const setCode = setContractCode(set);
    const leadPrevious = lead.before?.refs.contractCode ?? null;
    const changesLeadContract = (code: string) => (lead.before ? code !== leadPrevious : setCode !== null && setCode !== code);
    let contractCode = lead.refs.contractCode;
    let isFallback = false;
    // вид доступа и договор ведущего прежние: остальные товары не трогаются (старая сделка не выравнивается молча)
    const spreads = isAccessMove || changesLeadContract(contractCode);
    if (spreads && !fitsAll(catalog, targets, contractCode)) {
        const leadType = catalog.complects.byCode[lead.refs.complectCode]?.type;
        const leadAllowed = leadType ? filterContractsForSupply(catalog, leadType, lead.refs.supplyCode) : [];
        const common = leadAllowed.filter(item => fitsAll(catalog, targets, item.code));
        const pick =
            common.find(item => item.code === setCode) ??
            common.find(item => item.durationMonths === 1) ??
            common[0];
        if (!pick) {
            const [blocker] = contractBlockersAmong(catalog, [
                { row: lead.before ?? targets[0]!.row, complectCode: lead.refs.complectCode, supplyCode: lead.refs.supplyCode },
                ...targets.map(target => ({ row: target.row, complectCode: target.row.refs.complectCode, supplyCode: target.supplyCode })),
            ]);
            const blocked = targets.find(target => target.row.key === blocker?.row.key) ?? targets[0]!;
            return {
                ok: false,
                message: `Договор общий для набора: у ${rowLabelInSet(catalog, base, blocked.row)} с поставкой «${resolveSupply(catalog, blocked.supplyCode)?.name ?? blocked.supplyCode}» нет договора, общего с ведущим товаром на поставке «${resolveSupply(catalog, lead.refs.supplyCode)?.name ?? lead.refs.supplyCode}». ${fix}`,
            };
        }
        contractCode = pick.code;
        isFallback = pick.code !== lead.refs.contractCode;
    }

    const main = lead.build(contractCode);
    if (!main) {
        return {
            ok: false,
            message: lead.before ? explainRefsRebuildFailure(catalog, context, lead.before, { ...lead.refs, contractCode }) : null,
        };
    }

    let staged = upsertRow(base, main);
    for (const target of spreads ? targets : []) {
        if (!target.moved && target.row.refs.contractCode === contractCode) continue;
        const next = { supplyCode: target.supplyCode, contractCode };
        // товар, правленный до выравнивания, — от его версии до правки: правило количества один раз
        const original = changedRow && target.row.key === changedRow.key ? set.rows.find(old => old.key === changedRow.key) : undefined;
        const rebuilt = original
            ? rebuildRowWithRefs(catalog, context, original, { ...next, complectCode: changedRow?.refs.complectCode })
            : rebuildRowWithRefs(catalog, context, target.row, next);
        if (!rebuilt) {
            const supplyName = resolveSupply(catalog, target.supplyCode)?.name ?? target.supplyCode;
            return {
                ok: false,
                message: target.moved
                    ? `Вид доступа общий для набора: у ${rowLabelInSet(catalog, base, target.row, 'role')} с поставкой «${supplyName}» ${reasonAfterSupply(refsRebuildFailureOf(catalog, context, target.row, next))}. ${fix}`
                    : setContractFailureMessage(catalog, context, base, {
                          failedRow: target.row,
                          contractCode,
                          changedRow: main,
                          previousRow: lead.before,
                      }),
            };
        }
        staged = upsertRow(staged, rebuilt);
    }
    // количество в наборе общее: у всех товаров — количество ведущего после правила смены договора
    const leadQuantity = main.price.quantity;
    if (spreads) {
        for (const row of garantRows(staged)) {
            if (row.key === main.key || row.price.quantity === leadQuantity) continue;
            staged = upsertRow(staged, { ...row, price: applyCommercialEdit(row.price, { kind: 'quantity', value: leadQuantity }) });
        }
    }

    // в выдачу — всё, что отличается от набора до правки (и товар, правленный до выравнивания)
    const changed = garantRows(staged).filter(row => !set.rows.includes(row));
    const rows = [...changed.filter(row => row.key === main.key), ...changed.filter(row => row.key !== main.key)];
    const previousOf = (row: KRow) => set.rows.find(old => old.key === row.key);
    const contractMoved = rows.some(row => {
        const old = previousOf(row);
        return old !== undefined && old.refs.contractCode !== row.refs.contractCode;
    });
    const leadContractChanged = changesLeadContract(contractCode);
    const leadBefore = lead.before ? previousOf(main) : undefined;
    const usersOf = (code: string) => resolveSupply(catalog, code)?.usersQuantity ?? null;
    const quantityChanged = rows.filter(row => {
        const old = previousOf(row);
        return row.key !== main.key && old !== undefined && old.price.quantity !== row.price.quantity;
    });
    return {
        ok: true,
        setId: set.id,
        leadKey: main.key,
        rows,
        contract:
            leadContractChanged || contractMoved
                ? {
                      code: contractCode,
                      setWide: rows.some(row => row.key !== main.key),
                      // у ведущего количество стало 1 (многомесячный договор), значит у всех 1
                      quantityReset: leadBefore !== undefined && leadBefore.price.quantity !== leadQuantity,
                  }
                : null,
        // договор не ведущего: запасной общий или ведущий остался на своём, а остальные перешли на него
        commonContract: isFallback || (!leadContractChanged && contractMoved),
        quantityAligned: quantityChanged.length ? { quantity: leadQuantity, rows: quantityChanged } : null,
        access: isAccessMove
            ? {
                  kind,
                  odChanged: targets
                      .filter(target => target.moved && usersOf(target.row.refs.supplyCode) !== usersOf(target.supplyCode))
                      .map(target => rows.find(row => row.key === target.row.key) ?? target.row),
              }
            : null,
    };
};
