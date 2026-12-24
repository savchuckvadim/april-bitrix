'use client';

import { toast } from 'sonner';
import { useAppDispatch, useAppSelector } from '@/modules/app';
import {
    filterContractsForSupply,
    filterSuppliesForComplect,
    filterSuppliesForCurrentKind,
    selectCatalog,
} from '@/modules/entities/catalog';
import {
    contractsForSet,
    explainRefsRebuildFailure,
    rebuildRowWithRefs,
    rowSetActions,
    selectEditingSetId,
    selectRowSetContext,
    selectSetById,
    type CommercialEdit,
    type KRow,
    type RowRefsPatch,
} from '@/modules/entities/row-set';
import type { CommercialDisabled } from '../../commercial-inputs';

/**
 * Логика карточки строки: правки коммерции, рефов (комплект/ОД/договор
 * per-row), rename, удаление, disabled-матрица (свёрнутый вид, редактирование
 * другого сета). Наполнение товара — окном из его карточки (RowCompositionButton).
 */
export const useRowCard = (row: KRow, collapsed: boolean) => {
    const dispatch = useAppDispatch();
    const catalog = useAppSelector(selectCatalog);
    const context = useAppSelector(selectRowSetContext);
    const editingSetId = useAppSelector(selectEditingSetId);
    const generalSetId = useAppSelector(state => state.rowSet.general.id);
    const set = useAppSelector(state => selectSetById(state, row.setId));

    const contract = catalog.contracts.byCode[row.refs.contractCode] ?? null;
    const complect = row.refs.complectCode
        ? (catalog.complects.byCode[row.refs.complectCode] ?? null)
        : null;

    const isEditingThisSet = editingSetId === row.setId;
    const isBlurred = editingSetId !== null && !isEditingThisSet;
    // В свёрнутом виде построчные правки закрыты, пока сет не в режиме
    // редактирования (легаси: только Количество на total-строке)
    const rowsLocked = collapsed && !isEditingThisSet;
    const commercialDisabled: CommercialDisabled = {
        price: rowsLocked || isBlurred || Boolean(row.isFree),
        quantity: rowsLocked || isBlurred,
        discount: rowsLocked || isBlurred || Boolean(row.isFree),
        sum: rowsLocked || isBlurred || Boolean(row.isFree),
    };

    const commitCommercial = (edit: CommercialEdit) =>
        dispatch(
            rowSetActions.editRowCommercial({
                setId: row.setId,
                key: row.key,
                edit,
            }),
        );

    const toggleDiscountMode = () =>
        dispatch(
            rowSetActions.toggleDiscountMode({
                setId: row.setId,
                key: row.key,
            }),
        );

    const rename = (alternativeName: string | null) =>
        dispatch(
            rowSetActions.renameRow({
                setId: row.setId,
                key: row.key,
                alternativeName,
            }),
        );

    const remove = () =>
        dispatch(
            rowSetActions.removeRow({ setId: row.setId, key: row.key }),
        );

    /** Смена рефов garant-строки: пересборка через каталог + sync listener */
    const changeRefs = (next: RowRefsPatch) => {
        const rebuilt = rebuildRowWithRefs(catalog, context, row, next);
        if (!rebuilt) {
            toast.error(explainRefsRebuildFailure(catalog, context, row, next));
            return;
        }
        dispatch(rowSetActions.upsertRow(rebuilt));
    };

    // комплект основного набора выбран на шаге «Комплект»: главный товар
    const isMainProduct = row.role === 'main' && row.setId === generalSetId;
    // у главного товара — только вид доступа, выбранный на старте; у остальных
    // строк (дополнительные, наборы для сравнения) вид свободный
    const availableSupplies = !complect
        ? []
        : isMainProduct
          ? filterSuppliesForCurrentKind(catalog, complect.type, row.refs.supplyCode)
          : filterSuppliesForComplect(catalog.supplies.items, complect.type);
    const availableContracts = complect
        ? filterContractsForSupply(catalog, complect.type, row.refs.supplyCode)
        : [];

    return {
        catalog,
        contract,
        complect,
        isBlurred,
        canDelete: row.role !== 'main' && !rowsLocked && !isBlurred,
        canEditRefs:
            row.productType === 'garant' && !rowsLocked && !isBlurred,
        // комплект основного набора выбран на шаге «Комплект» — здесь не меняется
        complectLocked: isMainProduct,
        // договор один на набор и выбирается в его строке; у товара — только если общего договора нет
        contractLocked: set !== null && contractsForSet(catalog, set).length > 0,
        commercialDisabled,
        availableSupplies,
        availableContracts,
        allComplects: [
            ...catalog.complects.prof,
            ...catalog.complects.universal,
        ],
        commitCommercial,
        toggleDiscountMode,
        rename,
        remove,
        changeRefs,
    };
};
