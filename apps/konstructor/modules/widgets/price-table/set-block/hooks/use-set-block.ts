'use client';

import { toast } from 'sonner';
import { useAppDispatch, useAppSelector } from '@/modules/app';
import { selectCatalog } from '@/modules/entities/catalog';
import {
    buildTotalRow,
    changeSetContract,
    contractsForSet,
    explainRefsRebuildFailure,
    rowSetActions,
    selectEditingSetId,
    selectRowSetContext,
    setContractCode,
    type RowSet,
} from '@/modules/entities/row-set';
import { formatSetSummary } from '../../lib/format-set-summary.util';

/**
 * Логика блока сета: merge/unmerge, режим редактирования при свёрнутом
 * виде («карандаш»), договор набора, сводка, удаление comparison-сета, явный пересчёт
 * по текущим ценам (для восстановленных слепков).
 */
export const useSetBlock = (set: RowSet) => {
    const dispatch = useAppDispatch();
    const context = useAppSelector(selectRowSetContext);
    const catalog = useAppSelector(selectCatalog);
    const editingSetId = useAppSelector(selectEditingSetId);

    const total = buildTotalRow(set);
    const garantCount = set.rows.filter(
        row => row.productType === 'garant',
    ).length;

    const toggleCollapsed = () =>
        dispatch(rowSetActions.toggleCollapsed({ setId: set.id }));

    const toggleEditing = () =>
        dispatch(
            editingSetId === set.id
                ? rowSetActions.stopSetEditing()
                : rowSetActions.startSetEditing({ setId: set.id }),
        );

    const removeSet = () =>
        dispatch(rowSetActions.removeComparisonSet({ setId: set.id }));

    /** Договор один на набор: меняется у всех его товаров Гаранта, сервисы пересоберёт слушатель */
    const changeContract = (contractCode: string) => {
        const change = changeSetContract(catalog, context, set, contractCode);
        if (!change.ok) {
            toast.error(explainRefsRebuildFailure(catalog, context, change.failedRow, { contractCode }));
            return;
        }
        change.rows.forEach(row => dispatch(rowSetActions.upsertRow(row)));
    };

    const resync = () => dispatch(rowSetActions.resyncSet({ setId: set.id }));

    return {
        total,
        garantCount,
        contractCode: setContractCode(set),
        contracts: contractsForSet(catalog, set),
        changeContract,
        summary: formatSetSummary(set, context.withTax, catalog),
        canMerge: set.rows.length > 1,
        isEditing: editingSetId === set.id,
        isBlurred: editingSetId !== null && editingSetId !== set.id,
        toggleCollapsed,
        toggleEditing,
        removeSet,
        resync,
    };
};
