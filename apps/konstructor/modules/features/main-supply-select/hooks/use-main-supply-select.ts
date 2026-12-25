'use client';

import { toast } from 'sonner';
import { useAppDispatch, useAppSelector } from '@/modules/app';
import {
    filterSuppliesForCurrentKind,
    selectCatalog,
} from '@/modules/entities/catalog';
import {
    changeRowRefsInSet,
    contractChangeNotice,
    rowSetActions,
    selectGeneralSet,
    selectMainRow,
    selectRowSetContext,
} from '@/modules/entities/row-set';

/**
 * Вид поставки (ОД) главной строки. Правила те же, что у шапки цен: допустимые
 * поставки — по линейке комплекта и виду доступа, выбранному на старте (другого
 * вида в списке нет), смена идёт через changeRowRefsInSet
 * (матрица совместимости комплект × поставка × договор, цена из каталога).
 * Договор на этом шаге не виден, поэтому его автоматическую замену под новую
 * поставку озвучиваем сообщением. Договор общий для набора: подставленный
 * договор получают все товары основного набора (всё или ничего), количество
 * по правилу смены договора; сообщение говорит и об этом.
 */
export const useMainSupplySelect = () => {
    const dispatch = useAppDispatch();
    const catalog = useAppSelector(selectCatalog);
    const context = useAppSelector(selectRowSetContext);
    const mainRow = useAppSelector(selectMainRow);
    const general = useAppSelector(selectGeneralSet);

    const complect = mainRow?.refs.complectCode
        ? (catalog.complects.byCode[mainRow.refs.complectCode] ?? null)
        : null;

    const changeSupply = (supplyCode: string) => {
        if (!mainRow) return;
        const change = changeRowRefsInSet(catalog, context, general, mainRow, { supplyCode });
        if (!change.ok) {
            toast.error(change.message);
            return;
        }
        dispatch(rowSetActions.upsertSetRows({ setId: change.setId, rows: change.rows }));
        if (change.contract) {
            toast.info(contractChangeNotice(catalog, change.contract, 'supply'));
        }
    };

    return {
        hasMainRow: Boolean(mainRow),
        catalog,
        supplies:
            complect && mainRow
                ? filterSuppliesForCurrentKind(
                      catalog,
                      complect.type,
                      mainRow.refs.supplyCode,
                  )
                : [],
        supplyCode: mainRow?.refs.supplyCode ?? '',
        changeSupply,
    };
};
