import { ufKey, type PBXField } from '@workspace/pbx';
import type { SupplyFormItem } from '../model/dto';
import type { SupplyReportDraft } from '../model/types';
import { withDealValue } from './supply-deal-value.util';
import { supplyValueFromDraft } from './supply-draft.util';
import { supplyDealFieldOf, supplyFieldStore } from './supply-field-store.util';
import { supplyFileValue, supplyStoredFileOf } from './supply-file-value.util';

/** Откуда форма берёт сохранённое: поля портала, сделка из стора, черновик слепка. */
export interface SupplyStoredSource {
    fields: PBXField[] | null | undefined;
    deal: Record<string, unknown> | null | undefined;
    draft: SupplyReportDraft;
}

const withValue = (item: SupplyFormItem, value: SupplyFormItem['value'] | undefined): SupplyFormItem =>
    value === undefined ? item : { ...item, value };

/** Файл, который лежит в поле сделки, с именем из черновика; в сделке пусто — поле как есть. */
const withStoredFile = (item: SupplyFormItem, source: SupplyStoredSource): SupplyFormItem => {
    const field = supplyDealFieldOf(source.fields, item);
    const stored = field ? supplyStoredFileOf(source.deal?.[ufKey(field)]) : null;
    return stored ? { ...item, value: supplyFileValue(stored, source.draft[item.code]) } : item;
};

/**
 * Поле с тем, что сохранено раньше. Поле сделки — из сделки; поле без поля
 * сделки и вариант, которого нет на портале (он лежит в черновике), — из
 * черновика. Ничего не сохранено — поле как есть.
 */
const withStoredValue = (item: SupplyFormItem, source: SupplyStoredSource): SupplyFormItem => {
    if (item.type === 'file') return withStoredFile(item, source);
    const fromDraft = supplyValueFromDraft(item, source.draft[item.code]);
    const field = supplyDealFieldOf(source.fields, item);
    if (!field || (item.type === 'select' && fromDraft !== undefined)) return withValue(item, fromDraft);
    return withDealValue(item, field, source.deal?.[ufKey(field)]);
};

/**
 * Форма с бэка + то, что менеджер сохранил раньше. Нет сохранённого —
 * остаётся умолчание формы, поэтому умолчания экрана (подстановка номера)
 * ставятся после и заполняют только пустое.
 */
export const withStoredSupplyValues = (
    items: readonly SupplyFormItem[],
    source: SupplyStoredSource,
): SupplyFormItem[] => items.map(item => withStoredValue(item, source));

/**
 * Черновик сменился при открытой форме (другой период сервисного отдела):
 * поля черновика берут его значения, а нет их — значение сделки или
 * умолчание формы бэка (`defaults`). Чужой черновик в форме не остаётся; поля
 * сделки не трогаются. Файл из сделки получает имя из нового черновика;
 * приложенный в этой сессии (в поле его имя строкой) остаётся.
 */
export const withReplacedSupplyDraft = (
    items: readonly SupplyFormItem[],
    defaults: readonly SupplyFormItem[],
    source: SupplyStoredSource,
): SupplyFormItem[] =>
    items.map(item => {
        if (item.type === 'file') return typeof item.value === 'string' && item.value ? item : withStoredFile(item, source);
        if (supplyFieldStore(source.fields, item) !== 'draft') return item;
        const base = defaults.find(entry => entry.code === item.code) ?? item;
        return withStoredValue(base, source);
    });
