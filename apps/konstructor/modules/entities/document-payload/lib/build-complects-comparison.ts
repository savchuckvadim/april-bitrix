import { resolveSupply, type Catalog } from '../../catalog';
import type { Composition } from '../../composition';
import { rowDocName, setComplectCodes, type KRow, type RowSet } from '../../row-set';
import type { DocComparisonSide } from '../model/dto';
import { buildComplectGroups } from './build-complect-groups';
import { toDocRow } from './build-doc-rows';
import { comparableCompositions } from './comparable-compositions.util';
import { docComposition } from './doc-composition';
import { GENERAL_SET_NUMBER, alternativeSetNumber } from './doc-set-numbers';
import { docTotalRow } from './doc-total-row';
import { orderedGarantRows } from './set-composition';

/** Набор и то, что нужно его колонке: ведущая строка и объединённое наполнение */
interface ComparedSet {
    set: RowSet;
    lead: KRow;
    composition: Composition;
}

const comparedSetOf = (set: RowSet): ComparedSet | null => {
    const [lead] = orderedGarantRows(set);
    const composition = lead ? docComposition(lead, set) : null;
    return lead && composition ? { set, lead, composition } : null;
};

const toSide = (
    catalog: Catalog,
    { set, lead }: ComparedSet,
    composition: Composition,
    setNumber: number,
): DocComparisonSide => {
    const supplyName = resolveSupply(catalog, lead.refs.supplyCode)?.name;
    return {
        title: orderedGarantRows(set).map(rowDocName).join(' + '),
        ...(supplyName ? { supplyName } : {}),
        complect: buildComplectGroups(catalog, composition, setComplectCodes(set)),
        total: toDocRow(catalog, docTotalRow(set, lead), set.kind, setNumber, 0),
    };
};

/**
 * Две стороны таблицы сравнения (`complectsComparison` запроса КП): общий набор
 * слева, набор для сравнения справа. Наполнение стороны — объединённое по всему
 * набору, теми же правилами, что и в документе; название — имена его комплектов
 * через « + », итог — строка «Итого» набора. Блоки сопоставляет бэк.
 * У набора нет наполнения — сравнивать нечего, null.
 */
export const buildComplectsComparison = (
    catalog: Catalog,
    general: RowSet,
    alternative: RowSet,
): DocComparisonSide[] | null => {
    const left = comparedSetOf(general);
    const right = comparedSetOf(alternative);
    if (!left || !right) return null;
    const [leftComposition, rightComposition] = comparableCompositions(catalog, left.composition, right.composition);
    return [
        toSide(catalog, left, leftComposition, GENERAL_SET_NUMBER),
        toSide(catalog, right, rightComposition, alternativeSetNumber(0)),
    ];
};
