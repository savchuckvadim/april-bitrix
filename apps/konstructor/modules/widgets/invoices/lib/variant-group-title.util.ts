import { resolveVariantTitle, type ComplectVariantItem } from '@/modules/entities/complect-variant';

/**
 * Название варианта в заголовке группы: общее правило конструктора
 * (`resolveVariantTitle`): заголовок элемента смарта, пока он не пришёл —
 * «Вариант N» с номером элемента.
 */
export const variantGroupTitle = (
    variantSmartId: number,
    items: readonly ComplectVariantItem[],
): string => resolveVariantTitle(items, variantSmartId);
