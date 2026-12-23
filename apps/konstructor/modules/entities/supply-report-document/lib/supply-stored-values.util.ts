import { ufKey, type PBXField } from '@workspace/pbx';
import type { SupplyFormItem } from '../model/dto';
import type { SupplyReportDraft } from '../model/types';
import { supplyValueFromDeal } from './supply-deal-value.util';
import { supplyValueFromDraft } from './supply-draft.util';
import { supplyDealFieldOf, supplyFieldStore } from './supply-field-store.util';

/** Откуда форма берёт сохранённое: поля портала, сделка из стора, черновик слепка. */
export interface SupplyStoredSource {
    fields: PBXField[] | null | undefined;
    deal: Record<string, unknown> | null | undefined;
    draft: SupplyReportDraft;
}

const withValue = (item: SupplyFormItem, value: SupplyFormItem['value'] | undefined): SupplyFormItem =>
    value === undefined ? item : { ...item, value };

/** Сохранённое значение поля: из сделки или из черновика; ничего нет — undefined. */
const storedValueOf = (item: SupplyFormItem, source: SupplyStoredSource): SupplyFormItem['value'] | undefined => {
    if (item.type === 'file') return undefined;
    const field = supplyDealFieldOf(source.fields, item);
    return field
        ? supplyValueFromDeal(item, field, source.deal?.[ufKey(field)])
        : supplyValueFromDraft(item, source.draft[item.code]);
};

/**
 * Форма с бэка + то, что менеджер сохранил раньше. Поля сделки берутся из
 * сделки, остальные — из черновика. Нет сохранённого — остаётся умолчание
 * формы, поэтому умолчания экрана (подстановка номера) ставятся после и
 * заполняют только пустое.
 */
export const withStoredSupplyValues = (
    items: readonly SupplyFormItem[],
    source: SupplyStoredSource,
): SupplyFormItem[] => items.map(item => withValue(item, storedValueOf(item, source)));

/** Значения черновика поверх уже открытой формы: поля сделки не трогаются. */
export const withDraftSupplyValues = (
    items: readonly SupplyFormItem[],
    fields: PBXField[] | null | undefined,
    draft: SupplyReportDraft,
): SupplyFormItem[] =>
    items.map(item =>
        supplyFieldStore(fields, item) === 'draft' ? withValue(item, supplyValueFromDraft(item, draft[item.code])) : item,
    );
