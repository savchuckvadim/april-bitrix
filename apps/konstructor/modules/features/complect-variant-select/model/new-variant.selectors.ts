import type { RootState } from '@/modules/app/model/store';
import {
    buildOfRecord,
    isSameBuild,
    resolveNewVariantConfirm,
    selectVariantRecords,
    type VariantConfirm,
} from '@/modules/entities/complect-variant';

/**
 * Что спросить у менеджера перед «Новым вариантом» (null — ничего). Сравнивает
 * живую сборку с записью открытого варианта: расхождение значит, что в вариант
 * уйдут правки, которых там ещё нет. Разбор записи дорогой, поэтому селектор
 * зовут в момент нажатия кнопки, а не подпиской на стор.
 */
export const selectNewVariantConfirm = (state: RootState): VariantConfirm | null => {
    const { items, openVariantSmartId } = state.complectVariant;
    const { general, alternative, context } = state.rowSet;
    const open =
        openVariantSmartId === null
            ? null
            : (selectVariantRecords(state).find(record => record.variantSmartId === openVariantSmartId) ?? null);
    const recordBuild = open ? buildOfRecord(open) : null;
    const live = { regionCode: context.regionCode, general, alternative };
    return resolveNewVariantConfirm({
        openTitle: open
            ? items.find(item => item.id === open.variantSmartId)?.title ||
              `Вариант ${open.variantSmartId}`
            : null,
        hasUnsavedChanges: !recordBuild || !isSameBuild(recordBuild, live),
        hasRows: general.rows.length > 0,
    });
};
