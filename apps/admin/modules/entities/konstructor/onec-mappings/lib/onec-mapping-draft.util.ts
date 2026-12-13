import type {
    OnecItemRef,
    OnecMappingCell,
    OnecMappingCellContext,
    OnecMappingChange,
    OnecMappingColumn,
    OnecMappingDraft,
    OnecMappingDraftCell,
    OnecMappingRow,
} from '../model';
import { cellOf } from './onec-mapping-columns.util';
import { sameRef } from './onec-mapping-options.util';

/**
 * Чистые операции над черновиком соответствий — без React и сети. Черновик
 * хранит только отличия от сохранённого: правка, совпавшая с тем, что уже
 * на бэке, из него убирается.
 */

/** Ключ ячейки: наш код и слот колонки. */
export const cellKey = (entityCode: string, slot: string): string =>
    JSON.stringify([entityCode, slot]);

/** Правка черновика, если она действительно отличается от сохранённого. */
export const pendingDraftCell = (
    cell: OnecMappingCell,
    draftCell: OnecMappingDraftCell | undefined,
): OnecMappingDraftCell | undefined =>
    draftCell && !sameRef(draftCell.item, cell.current) ? draftCell : undefined;

const withoutKey = (draft: OnecMappingDraft, key: string): OnecMappingDraft =>
    Object.fromEntries(Object.entries(draft).filter(([entry]) => entry !== key));

/**
 * Поставить в ячейку элемент (`null` — снять). Совпало с сохранённым —
 * правка убирается. Снятие пишется в справочник текущего элемента: у блока
 * это один из четырёх справочников.
 */
export const putDraftCell = (
    draft: OnecMappingDraft,
    key: string,
    context: OnecMappingCellContext,
    item: OnecItemRef | null,
): OnecMappingDraft => {
    const rest = withoutKey(draft, key);
    if (sameRef(item, context.cell.current)) return rest;
    return {
        ...rest,
        [key]: {
            entityCode: context.entityCode,
            catalog: item?.catalog ?? context.cell.current?.catalog ?? context.cell.catalog,
            item,
        },
    };
};

/**
 * Черновик без правок, которые уже совпали с бэком (после сохранения или
 * «Заполнить подсказками») или потеряли свою строку. Ничего не убрано —
 * тот же объект, чтобы не будить React.
 */
export const pruneDraft = (
    draft: OnecMappingDraft,
    rows: readonly OnecMappingRow[],
    columns: readonly OnecMappingColumn[],
): OnecMappingDraft => {
    const keep = new Set<string>();
    for (const row of rows) {
        for (const column of columns) {
            const key = cellKey(row.entityCode, column.slot);
            const cell = cellOf(row, column);
            if (cell && pendingDraftCell(cell, draft[key])) keep.add(key);
        }
    }
    const keys = Object.keys(draft);
    if (keys.every(key => keep.has(key))) return draft;
    return Object.fromEntries(Object.entries(draft).filter(([key]) => keep.has(key)));
};

/** Что отправить на бэк: правки черновика, отличные от сохранённого. */
export const draftChanges = (
    draft: OnecMappingDraft,
    rows: readonly OnecMappingRow[],
    columns: readonly OnecMappingColumn[],
): OnecMappingChange[] => {
    const changes: OnecMappingChange[] = [];
    for (const row of rows) {
        for (const column of columns) {
            const cell = cellOf(row, column);
            const pending = cell && pendingDraftCell(cell, draft[cellKey(row.entityCode, column.slot)]);
            if (!pending) continue;
            changes.push({
                entityCode: pending.entityCode,
                catalog: pending.catalog,
                itemKey: pending.item?.itemKey ?? null,
            });
        }
    }
    return changes;
};
