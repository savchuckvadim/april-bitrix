import type { PBXField } from '@workspace/pbx';
import type { SupplyFormItem } from '../model/dto';
import type { SupplyDraftValue, SupplyReportDraft } from '../model/types';
import { supplyFieldStore } from './supply-field-store.util';
import { selectItemToValue, selectValueOf, textValueOf } from './supply-form.util';

/**
 * Черновик блока «Поставка» в слепке сделки: поля, которым нет места в
 * сделке. Пустое не пишется; вариант хранится кодом.
 */

const draftValueOf = (item: SupplyFormItem): SupplyDraftValue | null => {
    if (item.type === 'select') {
        const option = selectValueOf(item);
        return option ? { code: option.code } : null;
    }
    const value = textValueOf(item);
    return value.trim() ? value : null;
};

/** Черновик из видимых полей формы: только то, что хранится в слепке. */
export const buildSupplyDraft = (
    visible: readonly SupplyFormItem[],
    fields: PBXField[] | null | undefined,
): SupplyReportDraft => {
    const draft: SupplyReportDraft = {};
    for (const item of visible) {
        if (supplyFieldStore(fields, item) !== 'draft') continue;
        const value = draftValueOf(item);
        if (value !== null) draft[item.code] = value;
    }
    return draft;
};

/** Значение черновика → значение поля формы; нет в черновике или вариант неизвестен — undefined. */
export const supplyValueFromDraft = (
    item: SupplyFormItem,
    value: SupplyDraftValue | undefined,
): SupplyFormItem['value'] | undefined => {
    if (value === undefined) return undefined;
    if (item.type === 'select') {
        const code = typeof value === 'object' ? value.code : null;
        const option = code ? item.items?.find(candidate => candidate.code === code) : undefined;
        return option ? selectItemToValue(option) : undefined;
    }
    return typeof value === 'string' && value.trim() ? value : undefined;
};

const isDraftValue = (value: unknown): value is SupplyDraftValue =>
    typeof value === 'string' ||
    (typeof value === 'object' &&
        value !== null &&
        typeof (value as { code?: unknown }).code === 'string');

/** Черновик из слепка: JSON с сервера, берутся только строки и варианты с кодом. */
export const normalizeSupplyDraft = (raw: unknown): SupplyReportDraft => {
    if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return {};
    const draft: SupplyReportDraft = {};
    for (const [code, value] of Object.entries(raw)) {
        if (!isDraftValue(value)) continue;
        draft[code] = typeof value === 'string' ? value : { code: value.code };
    }
    return draft;
};
