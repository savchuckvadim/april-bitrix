'use client';

import { useCallback, useEffect, useMemo } from 'react';
import type {
    OnecColumnOptions,
    OnecItemRef,
    OnecMappingDraft,
    OnecMappingDraftUpdate,
    OnecMappingEntityType,
} from '../../model';
import { columnCatalogs, mappingColumns } from '../onec-mapping-columns.util';
import { draftChanges, pruneDraft, putDraftCell } from '../onec-mapping-draft.util';
import { buildColumnOptions, emptyCatalogs } from '../onec-mapping-options.util';
import { buildMappingView, mappingStats, statsLine } from '../onec-mapping-view.util';
import {
    useAutoFillOnecMappings,
    useOnecMappingRows,
    useOnecPickItems,
    useWriteOnecMappings,
} from './use-onec-mappings';

const EMPTY_DRAFT: OnecMappingDraft = {};

export interface UseOnecMappingsTabParams {
    portalId: number;
    entityType: OnecMappingEntityType;
    draft: OnecMappingDraft;
    updateDraft: (type: OnecMappingEntityType, update: OnecMappingDraftUpdate) => void;
}

/**
 * Вкладка соответствий: строки бэка, варианты выбора по справочникам,
 * черновик поверх сохранённого, сохранение и автоподбор. После каждого
 * перечитывания строк черновик чистится от правок, которые уже совпали с
 * бэком, — так «Сохранить» и «Заполнить подсказками» не оставляют хвостов.
 */
export const useOnecMappingsTab = ({
    portalId,
    entityType,
    draft,
    updateDraft,
}: UseOnecMappingsTabParams) => {
    const rows = useOnecMappingRows(portalId, entityType);
    const columns = useMemo(() => mappingColumns(entityType), [entityType]);
    const catalogs = useMemo(() => columnCatalogs(columns), [columns]);
    const pick = useOnecPickItems(portalId, catalogs);
    const write = useWriteOnecMappings(portalId, entityType);
    const autoFill = useAutoFillOnecMappings(portalId, entityType);

    const change = useCallback(
        (update: OnecMappingDraftUpdate) => updateDraft(entityType, update),
        [updateDraft, entityType],
    );

    useEffect(() => {
        const fresh = rows.data;
        if (fresh) change(current => pruneDraft(current, fresh, columns));
    }, [rows.data, columns, change]);

    const optionsBySlot = useMemo(
        () =>
            Object.fromEntries(
                columns.map((column): [string, OnecColumnOptions] => [
                    column.slot,
                    buildColumnOptions(column, pick.byCatalog),
                ]),
            ),
        [columns, pick.byCatalog],
    );
    const view = useMemo(
        () => buildMappingView(rows.data ?? [], columns, draft, optionsBySlot),
        [rows.data, columns, draft, optionsBySlot],
    );
    const changes = useMemo(
        () => draftChanges(draft, rows.data ?? [], columns),
        [draft, rows.data, columns],
    );
    const stats = useMemo(() => statsLine(mappingStats(rows.data ?? [])), [rows.data]);

    const apply = (key: string, item: OnecItemRef | null) => {
        const context = view.contexts.get(key);
        if (context) change(current => putDraftCell(current, key, context, item));
    };

    return {
        columns,
        rows: view.rows,
        isLoading: rows.isLoading,
        error: rows.error,
        stats,
        optionsLoading: pick.isLoading,
        optionsError: pick.error,
        emptyCatalogs: pick.isLoading || pick.error ? [] : emptyCatalogs(catalogs, pick.byCatalog),
        changesCount: changes.length,
        isSaving: write.isPending,
        isFilling: autoFill.isPending,
        pick: (key: string, value: string) => {
            const context = view.contexts.get(key);
            const ref = context ? optionsBySlot[context.slot]?.refs.get(value) : undefined;
            if (ref) apply(key, ref);
        },
        accept: (key: string) => {
            const suggestion = view.contexts.get(key)?.cell.suggestion;
            if (suggestion) apply(key, suggestion);
        },
        clear: (key: string) => apply(key, null),
        discard: () => change(() => EMPTY_DRAFT),
        save: () => {
            if (changes.length > 0) write.mutate(changes);
        },
        fill: () => autoFill.mutate(),
    };
};

/** Состояние вкладки для её частей вёрстки. */
export type OnecMappingsTabState = ReturnType<typeof useOnecMappingsTab>;
