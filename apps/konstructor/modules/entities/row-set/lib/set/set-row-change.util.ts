import { resolveSupply, type Catalog } from '../../../catalog';
import type { KRow, RowSet } from '../../model/types';
import {
    explainRefsRebuildFailure,
    rebuildRowWithRefs,
    type RowRefsPatch,
} from '../row/rebuild-row-refs.util';
import { alignSetToLead, type SetAlignResult } from './set-access-kind.util';
import { describeSetContractChange, type SetRowsChange } from './set-change.util';
import { setContractFailureMessage } from './set-contract-notice.util';
import { changeSetContract, setContractCode } from './set-contract.util';
import { garantRows, leadGarantRow, upsertRow } from './set-ops.util';
import type { RowSetContext } from './sync-set.util';

/**
 * Договор в наборе общий (решение владельца 25.12.2026): товар Гаранта со
 * своим новым договором (подставлен цепочкой сброса от поставки или
 * комплекта, новый товар мастера) меняет договор всего набора. Договор
 * прежний: пишется только этот товар.
 * Новый договор идёт через changeSetContract: всё или ничего, количество по
 * quantityAfterContractChange от договора набора до правки. row уже собран
 * с новыми рефами; в set его прежняя версия (или его нет: новый товар).
 * Новый товар выравнивает набор, только если у набора есть общий договор:
 * в старой сделке с разными договорами он встаёт со своим, остальные не
 * трогаются (выравнивает явная смена договора).
 */
export const applyRowToSet = (
    catalog: Catalog,
    context: RowSetContext,
    set: RowSet,
    row: KRow,
): SetRowsChange => {
    const previous = set.rows.find(item => item.key === row.key) ?? null;
    const setCode = setContractCode(set);
    const contractCode = row.refs.contractCode;
    const contractChanged = previous
        ? previous.refs.contractCode !== contractCode
        : setCode !== null && setCode !== contractCode;
    if (!contractChanged) return { ok: true, setId: set.id, rows: [row], contract: null };

    const change = changeSetContract(catalog, context, upsertRow(set, row), contractCode, setCode);
    if (!change.ok) {
        return {
            ok: false,
            message: setContractFailureMessage(catalog, context, set, {
                failedRow: change.failedRow,
                contractCode,
                changedRow: row,
                previousRow: previous,
            }),
        };
    }
    const own = change.rows.find(item => item.key === row.key) ?? row;
    const rows = [own, ...change.rows.filter(item => item.key !== row.key)];
    return { ok: true, setId: set.id, rows, contract: describeSetContractChange(set, rows, row.key, contractCode) };
};

/** Результат выравнивания — как правка товара; без сообщения (ведущий не собрался) — сообщение о самой правке */
const asRowsChange = (aligned: SetAlignResult, fallbackMessage: () => string): SetRowsChange =>
    aligned.ok ? aligned : { ok: false, message: aligned.message ?? fallbackMessage() };

/**
 * Смена комплекта или ОД товара Гаранта в наборе: пересборка товара
 * (rebuildRowWithRefs), затем его договор — всему набору (applyRowToSet).
 * Вид доступа в наборе один, его задаёт ведущий товар (alignSetToLead):
 * - первый товар набора для сравнения, сменив вид доступа, переводит на него
 *   весь набор, как шаг «Параметры» у «Основного»;
 * - старый набор для сравнения с товарами разного вида: правка другого товара
 *   на вид первого выравнивает по нему весь набор (иначе отказ уводил бы к
 *   первому товару, который уже на нужном виде).
 * Один путь для карточки на «Ценах», ОД главного товара, экрана «Комплект» и
 * подсказки о подходящем комплекте.
 */
export const changeRowRefsInSet = (
    catalog: Catalog,
    context: RowSetContext,
    set: RowSet,
    row: KRow,
    next: Pick<RowRefsPatch, 'complectCode' | 'supplyCode'>,
    options: { keepComposition?: boolean } = {},
): SetRowsChange => {
    const rebuilt = rebuildRowWithRefs(catalog, context, row, next, options);
    if (!rebuilt) return { ok: false, message: explainRefsRebuildFailure(catalog, context, row, next) };
    const explain = () => explainRefsRebuildFailure(catalog, context, row, next);
    const kindOf = (supplyCode: string) => resolveSupply(catalog, supplyCode)?.type;
    const kindAfter = kindOf(rebuilt.refs.supplyCode);
    const lead = leadGarantRow(set);
    if (set.kind === 'general' || !lead || !kindAfter) return applyRowToSet(catalog, context, set, rebuilt);

    if (lead.key === row.key) {
        if (kindAfter === kindOf(row.refs.supplyCode)) return applyRowToSet(catalog, context, set, rebuilt);
        const refs = { complectCode: rebuilt.refs.complectCode ?? '', supplyCode: rebuilt.refs.supplyCode, contractCode: rebuilt.refs.contractCode };
        const build = (contractCode: string) =>
            contractCode === rebuilt.refs.contractCode
                ? rebuilt
                : rebuildRowWithRefs(catalog, context, row, { ...next, contractCode }, options);
        return asRowsChange(alignSetToLead(catalog, context, set, { before: row, refs, build }, kindAfter), explain);
    }

    const leadKind = kindOf(lead.refs.supplyCode);
    const hasOtherKind = garantRows(set).some(
        item => item.key !== row.key && item.key !== lead.key && kindOf(item.refs.supplyCode) !== leadKind,
    );
    if (!leadKind || kindAfter !== leadKind || !hasOtherKind) return applyRowToSet(catalog, context, set, rebuilt);
    const refs = { complectCode: lead.refs.complectCode ?? '', supplyCode: lead.refs.supplyCode, contractCode: lead.refs.contractCode };
    const build = (contractCode: string) =>
        contractCode === lead.refs.contractCode ? lead : rebuildRowWithRefs(catalog, context, lead, { contractCode });
    return asRowsChange(alignSetToLead(catalog, context, set, { before: lead, refs, build }, leadKind, rebuilt), explain);
};
