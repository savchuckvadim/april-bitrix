'use client';

import { toast } from 'sonner';
import { useAppDispatch, useAppSelector } from '@/modules/app';
import { selectCatalog } from '@/modules/entities/catalog';
import {
    changeRowRefsInSet,
    contractBlockers,
    contractChangeCauseOf,
    rowLabelInSet,
    rowSetActions,
    selectEditingSetId,
    selectRowSetContext,
    selectSetById,
    setChangeNotice,
    suppliesInSet,
    type CommercialEdit,
    type KRow,
    type RowRefsPatch,
} from '@/modules/entities/row-set';
import type { CommercialDisabled } from '../../commercial-inputs';
import { rowContractHint } from '../lib/row-contract-hint.util';

/**
 * Логика карточки строки: правки коммерции, рефов (комплект/ОД; договор общий
 * для набора и выбирается в его строке, у товара на его месте подсказка;
 * договор, подставленный цепочкой сброса, — смена договора всего набора;
 * вид доступа задаёт ведущий товар набора, suppliesInSet), rename, удаление,
 * disabled-матрица (свёрнутый вид, редактирование другого сета). Наполнение
 * товара — окном из его карточки (RowCompositionButton).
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

    /**
     * Смена рефов garant-строки: пересборка через каталог + sync listener.
     * Договор, подставленный цепочкой сброса, — договор всего набора; новый вид
     * доступа первого товара набора для сравнения — вид всего набора. Всё или
     * ничего, о смене у других товаров говорит сообщение.
     */
    const changeRefs = (next: Pick<RowRefsPatch, 'complectCode' | 'supplyCode'>) => {
        if (!set) return;
        const change = changeRowRefsInSet(catalog, context, set, row, next);
        if (!change.ok) {
            toast.error(change.message);
            return;
        }
        dispatch(rowSetActions.upsertSetRows({ setId: change.setId, rows: change.rows }));
        const notice = setChangeNotice(catalog, set, change, contractChangeCauseOf(next));
        if (notice) toast.info(notice);
    };

    // комплект основного набора выбран на шаге «Комплект»: главный товар
    const isMainProduct = row.role === 'main' && row.setId === generalSetId;
    // вид доступа в наборе один: у главного — вид его поставки (меняют «Параметры»),
    // у первого товара набора для сравнения — любой, у остальных — вид ведущего
    const availableSupplies = complect ? suppliesInSet(catalog, set, complect.type, row.key) : [];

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
        // договор один на набор и выбирается в его строке; у товара — подсказка, где его менять
        contractHint: rowContractHint(
            set ? contractBlockers(catalog, set).map(blocker => rowLabelInSet(catalog, set, blocker)) : [],
        ),
        commercialDisabled,
        availableSupplies,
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
