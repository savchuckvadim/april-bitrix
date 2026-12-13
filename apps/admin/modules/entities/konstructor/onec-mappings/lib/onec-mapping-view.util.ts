import type {
    OnecColumnOptions,
    OnecMappingBadge,
    OnecMappingCell,
    OnecMappingCellContext,
    OnecMappingCellStatus,
    OnecMappingCellView,
    OnecMappingColumn,
    OnecMappingDraft,
    OnecMappingDraftCell,
    OnecMappingRow,
    OnecMappingStats,
    OnecMappingView,
} from '../model';
import { cellOf } from './onec-mapping-columns.util';
import { ONEC_CELL_STATUS_BADGE, ONEC_REMOVED_BADGE } from './onec-mapping.consts';
import { cellKey, pendingDraftCell } from './onec-mapping-draft.util';
import { EMPTY_COLUMN_OPTIONS, refLabel, refValue, sameRef } from './onec-mapping-options.util';

const statusOf = (
    cell: OnecMappingCell,
    pending: OnecMappingDraftCell | undefined,
): OnecMappingCellStatus => {
    if (pending) return 'draft';
    if (!cell.current) return 'empty';
    return cell.source ?? 'manual';
};

/**
 * Ячейка для показа: что стоит с учётом черновика, бейджи источника и
 * «нет в выгрузке», подсказка (если отличается от выбранного). Выбранного
 * элемента может не быть среди вариантов (удалён из выгрузки или справочник
 * ещё грузится) — тогда он добавляется вариантом сверху, чтобы поле
 * показывало его имя.
 */
export const buildCellView = (
    key: string,
    cell: OnecMappingCell,
    draftCell: OnecMappingDraftCell | undefined,
    column: OnecMappingColumn,
    columnOptions: OnecColumnOptions,
): OnecMappingCellView => {
    const pending = pendingDraftCell(cell, draftCell);
    const effective = pending ? pending.item : (cell.current ?? null);
    const value = effective ? refValue(effective) : undefined;
    const options =
        effective && value && !columnOptions.refs.has(value)
            ? [
                  {
                      value,
                      label: effective.removed
                          ? `${refLabel(effective)} (нет в выгрузке)`
                          : refLabel(effective),
                      hint: column.catalogs.length > 1 ? effective.catalog : undefined,
                  },
                  ...columnOptions.options,
              ]
            : columnOptions.options;

    const badges: OnecMappingBadge[] = [];
    const statusBadge = ONEC_CELL_STATUS_BADGE[statusOf(cell, pending)];
    if (statusBadge) badges.push(statusBadge);
    if (effective?.removed) badges.push(ONEC_REMOVED_BADGE);

    const suggestion =
        cell.suggestion && !sameRef(cell.suggestion, effective) ? cell.suggestion : null;
    const suggestionLabel = suggestion
        ? column.catalogs.length > 1
            ? `${refLabel(suggestion)} (${suggestion.catalog})`
            : refLabel(suggestion)
        : null;

    return { key, value, options, effective, badges, suggestion, suggestionLabel };
};

/**
 * Строки вкладки для показа и контексты ячеек по ключу (кто, какой слот,
 * что сохранено) — по ним хук правит черновик.
 */
export const buildMappingView = (
    rows: readonly OnecMappingRow[],
    columns: readonly OnecMappingColumn[],
    draft: OnecMappingDraft,
    optionsBySlot: Readonly<Record<string, OnecColumnOptions>>,
): OnecMappingView => {
    const contexts = new Map<string, OnecMappingCellContext>();
    const views = rows.map(row => ({
        entityCode: row.entityCode,
        entityName: row.entityName,
        hint: row.hint ?? null,
        cells: columns.map(column => {
            const cell = cellOf(row, column);
            if (!cell) return { slot: column.slot, view: null };
            const key = cellKey(row.entityCode, column.slot);
            contexts.set(key, { entityCode: row.entityCode, slot: column.slot, cell });
            return {
                slot: column.slot,
                view: buildCellView(
                    key,
                    cell,
                    draft[key],
                    column,
                    optionsBySlot[column.slot] ?? EMPTY_COLUMN_OPTIONS,
                ),
            };
        }),
    }));
    return { rows: views, contexts };
};

/** Заполненность вкладки по сохранённому на бэке. */
export const mappingStats = (rows: readonly OnecMappingRow[]): OnecMappingStats =>
    rows
        .flatMap(row => row.cells)
        .reduce<OnecMappingStats>(
            (stats, cell) => ({
                cells: stats.cells + 1,
                filled: stats.filled + (cell.current ? 1 : 0),
                suggested: stats.suggested + (!cell.current && cell.suggestion ? 1 : 0),
                removed: stats.removed + (cell.current?.removed ? 1 : 0),
            }),
            { cells: 0, filled: 0, suggested: 0, removed: 0 },
        );

/** Надпись кнопки сохранения: идёт запрос или сколько правок уйдёт. */
export const saveButtonLabel = (changesCount: number, isSaving: boolean): string => {
    if (isSaving) return 'Сохраняем…';
    return changesCount > 0 ? `Сохранить (${changesCount})` : 'Сохранить';
};

/** Сводка вкладки одной строкой. */
export const statsLine = (stats: OnecMappingStats): string =>
    [
        `Сопоставлено ${stats.filled} из ${stats.cells}`,
        stats.suggested > 0 ? `есть подсказка для пустых: ${stats.suggested}` : null,
        stats.removed > 0 ? `выбранных элементов нет в выгрузке: ${stats.removed}` : null,
    ]
        .filter(Boolean)
        .join(' · ');
