import { findFieldItemByBitrixId, findFieldItemByCode, ufKey, type PBXField } from '@workspace/pbx';
// прямым путём: баррель offer-document тянет thunk'и
import { toInputDate } from '../../offer-document/lib/document-defaults.util';
import type { SupplyFormItem, SupplyFormSelectItem } from '../model/dto';
import { supplyDealFieldOf } from './supply-field-store.util';
import { selectItemToValue, selectValueOf, textValueOf } from './supply-form.util';

/**
 * Значение поля блока «Поставка» ↔ поле сделки: дата — `YYYY-MM-DD`, текст —
 * строкой, вариант — id варианта на портале.
 */

/** Варианты формы, у которых на портале другой код (так их сводит и init-supply бэка). */
const PORTAL_OPTION_CODE: Readonly<Record<string, Readonly<Record<string, string>>>> = {
    invoice_result: { in_progress: 'in_work' },
};

const portalOptionCode = (itemCode: string, optionCode: string): string =>
    PORTAL_OPTION_CODE[itemCode]?.[optionCode] ?? optionCode;

/** Вариант формы по коду варианта на портале. */
const formOptionOf = (item: SupplyFormItem, portalCode: string): SupplyFormSelectItem | null =>
    item.items?.find(option => portalOptionCode(item.code, option.code) === portalCode) ?? null;

const text = (value: unknown): string =>
    typeof value === 'string' ? value.trim() : typeof value === 'number' ? String(value) : '';

/** id варианта списка в сделке: число или непустая строка; пусто, false, массив — null. */
const enumId = (value: unknown): string | number | null => {
    if (typeof value === 'number') return value;
    return typeof value === 'string' && value.trim() ? value : null;
};

/**
 * Значение поля сделки → значение поля формы. В сделке пусто или там вариант,
 * которого нет в форме, — undefined: остаётся умолчание формы.
 */
export const supplyValueFromDeal = (
    item: SupplyFormItem,
    field: PBXField,
    raw: unknown,
): SupplyFormItem['value'] | undefined => {
    if (item.type === 'select') {
        const id = enumId(raw);
        const portalItem = id === null ? null : findFieldItemByBitrixId(field, id);
        const option = portalItem ? formOptionOf(item, portalItem.code) : null;
        return option ? selectItemToValue(option) : undefined;
    }
    const value = item.type === 'date' ? toInputDate(raw) : text(raw);
    return value || undefined;
};

/** Значение формы → значение поля сделки; варианта нет на портале — null. */
const supplyValueToDeal = (item: SupplyFormItem, field: PBXField): string | number | null => {
    if (item.type !== 'select') return textValueOf(item).trim();
    const option = selectValueOf(item);
    const portalItem = option ? findFieldItemByCode(field, portalOptionCode(item.code, option.code)) : null;
    return portalItem ? portalItem.bitrixId : null;
};

/** В сделке уже то же значение, что на экране. */
const sameAsDeal = (item: SupplyFormItem, current: unknown, next: string | number): boolean => {
    if (item.type === 'select') return enumId(current) !== null && String(current) === String(next);
    return (item.type === 'date' ? toInputDate(current) : text(current)) === next;
};

/**
 * Что записать в сделку после правки поля. Поле живёт не в сделке, варианта
 * нет на портале или в сделке уже то же значение — null, запроса не будет.
 */
export const supplyDealWrite = (
    item: SupplyFormItem,
    fields: PBXField[] | null | undefined,
    deal: Record<string, unknown> | null | undefined,
): { value: string | number } | null => {
    const field = supplyDealFieldOf(fields, item);
    if (!field) return null;
    const value = supplyValueToDeal(item, field);
    if (value === null || sameAsDeal(item, deal?.[ufKey(field)], value)) return null;
    return { value };
};
