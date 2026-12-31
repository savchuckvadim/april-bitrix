import type { PBXField } from '@workspace/pbx';
import type { SupplyFormItem } from '../model/dto';
import type { SupplyDraftValue, SupplyReportDraft } from '../model/types';
import { supplyFieldStore } from './supply-field-store.util';
import { isSupplyDraftFile } from './supply-file-value.util';
import { selectItemToValue, selectValueOf, textValueOf } from './supply-form.util';

/**
 * Черновик блока «Поставка» в слепке сделки: поля, которым нет места в
 * сделке и которые менеджер правил. Пустое не пишется; вариант хранится кодом.
 * У файла, который лежит в сделке, черновик помнит имя.
 */

const draftValueOf = (item: SupplyFormItem): SupplyDraftValue | null => {
    if (item.type === 'select') {
        const option = selectValueOf(item);
        return option ? { code: option.code } : null;
    }
    const value = textValueOf(item);
    return value.trim() ? value : null;
};

/**
 * Черновик из полей формы: правленные менеджером поля, которые хранятся в
 * слепке. Скрытые поля (группа закрыта ответом «Нет») значение не теряют;
 * умолчания формы и подставленный номер счёта — не выбор менеджера, их нет:
 * при новом счёте номер снова возьмётся из сделки.
 */
export const buildSupplyDraft = (
    items: readonly SupplyFormItem[],
    fields: PBXField[] | null | undefined,
    touched: readonly string[],
): SupplyReportDraft => {
    const draft: SupplyReportDraft = {};
    for (const item of items) {
        if (!touched.includes(item.code) || supplyFieldStore(fields, item) !== 'draft') continue;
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
        const code = typeof value === 'object' && 'code' in value ? value.code : null;
        const option = code ? item.items?.find(candidate => candidate.code === code) : undefined;
        return option ? selectItemToValue(option) : undefined;
    }
    return typeof value === 'string' && value.trim() ? value : undefined;
};

/** Имена файлов сделки из черновика: правка остальных полей их не теряет. */
export const supplyDraftFiles = (draft: SupplyReportDraft): SupplyReportDraft =>
    Object.fromEntries(Object.entries(draft).filter(([, value]) => isSupplyDraftFile(value)));

/** Коды полей черновика, которые правил менеджер; имя файла правкой не считается. */
export const supplyDraftTouched = (draft: SupplyReportDraft): string[] =>
    Object.keys(draft).filter(code => !isSupplyDraftFile(draft[code]));

/** Черновики с одним и тем же содержимым: порядок полей не важен. */
export const isSameSupplyDraft = (left: SupplyReportDraft, right: SupplyReportDraft): boolean => {
    const codes = Object.keys(left);
    return (
        codes.length === Object.keys(right).length &&
        codes.every(code => JSON.stringify(left[code]) === JSON.stringify(right[code]))
    );
};

/** Значение черновика из JSON; незнакомая форма — null. */
const readDraftValue = (value: unknown): SupplyDraftValue | null => {
    if (typeof value === 'string') return value;
    if (isSupplyDraftFile(value)) return { fileId: value.fileId, name: value.name };
    if (typeof value !== 'object' || value === null) return null;
    const { code } = value as { code?: unknown };
    return typeof code === 'string' ? { code } : null;
};

/** Черновик из слепка: JSON с сервера, берутся только строки, варианты с кодом и имена файлов. */
export const normalizeSupplyDraft = (raw: unknown): SupplyReportDraft => {
    if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return {};
    const draft: SupplyReportDraft = {};
    for (const [code, value] of Object.entries(raw)) {
        const read = readDraftValue(value);
        if (read !== null) draft[code] = read;
    }
    return draft;
};
