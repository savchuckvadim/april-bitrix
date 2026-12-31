import { findFieldItemByBitrixId, ufKey, type PBXField, type PBXFieldItem } from '@workspace/pbx';
// прямым путём: баррель offer-document тянет thunk'и
import { toInputDate } from '../../offer-document/lib/document-defaults.util';
import type { SupplyFormItem, SupplyFormSelectItem } from '../model/dto';
import { portalOptionCode, portalOptionOf, supplyDealFieldOf, supplyFieldStore } from './supply-field-store.util';
import { selectItemToValue, selectValueOf, textValueOf } from './supply-form.util';

/**
 * Значение поля блока «Поставка» ↔ поле сделки: дата — `YYYY-MM-DD`, текст —
 * строкой, вариант — id варианта на портале.
 */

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

/** Вариант сделки, которого нет в форме: показывается как есть, в конце списка. */
const dealOnlyOption = (item: SupplyFormItem, portalItem: PBXFieldItem): SupplyFormSelectItem => ({
    id: item.items?.length ?? 0,
    code: portalItem.code,
    name: portalItem.name,
    title: portalItem.title || portalItem.name,
});

/** Список по сделке: её вариант, тот же, что в форме, или добавленный как есть. */
const withDealOption = (item: SupplyFormItem, field: PBXField, raw: unknown): SupplyFormItem => {
    const id = enumId(raw);
    // в сделке пусто: менеджер не выбирал, остаётся умолчание формы
    if (id === null) return item;
    const portalItem = findFieldItemByBitrixId(field, id);
    // вариант сделки неизвестен порталу: умолчание формы его не подменяет, поле пустое
    if (!portalItem) return { ...item, value: null };
    const option = formOptionOf(item, portalItem.code);
    if (option) return { ...item, value: selectItemToValue(option) };
    const extra = dealOnlyOption(item, portalItem);
    return { ...item, items: [...(item.items ?? []), extra], value: selectItemToValue(extra) };
};

/**
 * Поле формы со значением из сделки. В сделке пусто — остаётся умолчание
 * формы. Вариант, которого в форме нет (`contract_result = scan`), стоит как
 * есть; вариант, неизвестный порталу, даёт пустое поле: в отчёт без правки
 * менеджера не уходит чужое умолчание.
 */
export const withDealValue = (item: SupplyFormItem, field: PBXField, raw: unknown): SupplyFormItem => {
    if (item.type === 'select') return withDealOption(item, field, raw);
    const value = item.type === 'date' ? toInputDate(raw) : text(raw);
    return value ? { ...item, value } : item;
};

/** Значение формы → значение поля сделки; варианта нет на портале — null. */
const supplyValueToDeal = (item: SupplyFormItem, field: PBXField): string | number | null => {
    if (item.type !== 'select') return textValueOf(item).trim();
    const option = selectValueOf(item);
    const portalItem = option ? portalOptionOf(field, item.code, option.code) : null;
    return portalItem ? portalItem.bitrixId : null;
};

/** В сделке уже то же значение, что на экране. */
const sameAsDeal = (item: SupplyFormItem, current: unknown, next: string | number): boolean => {
    if (item.type === 'select') return enumId(current) !== null && String(current) === String(next);
    return (item.type === 'date' ? toInputDate(current) : text(current)) === next;
};

/**
 * Что записать в сделку после правки поля. Поле живёт не в сделке (в том
 * числе вариант, которого на портале нет: он в черновике) или в сделке уже то
 * же значение — null, запроса не будет. Файл пишет `saveSupplyFile`.
 */
export const supplyDealWrite = (
    item: SupplyFormItem,
    fields: PBXField[] | null | undefined,
    deal: Record<string, unknown> | null | undefined,
): { value: string | number } | null => {
    const field = supplyDealFieldOf(fields, item);
    if (!field || item.type === 'file' || supplyFieldStore(fields, item) !== 'deal') return null;
    const value = supplyValueToDeal(item, field);
    if (value === null || sameAsDeal(item, deal?.[ufKey(field)], value)) return null;
    return { value };
};
