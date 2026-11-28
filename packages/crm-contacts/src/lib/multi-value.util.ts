import type { ContactMultiFieldWrite, ContactMultiValue } from '../model';
import { normalizePhone } from './contact-validate.util';

/** Что приходит из Битрикса в `PHONE` и `EMAIL`. */
export interface RawMultiField {
    ID?: number | string;
    VALUE?: string;
    VALUE_TYPE?: string;
}

export interface MultiValueTypeOption {
    value: string;
    label: string;
}

/** Подтипы телефона (`VALUE_TYPE`), которые знает форма. */
export const PHONE_TYPE_OPTIONS: MultiValueTypeOption[] = [
    { value: 'WORK', label: 'Рабочий' },
    { value: 'MOBILE', label: 'Мобильный' },
    { value: 'HOME', label: 'Домашний' },
    { value: 'OTHER', label: 'Другой' },
];

/** Подтипы почты (`VALUE_TYPE`), которые знает форма. */
export const EMAIL_TYPE_OPTIONS: MultiValueTypeOption[] = [
    { value: 'WORK', label: 'Рабочая' },
    { value: 'HOME', label: 'Личная' },
    { value: 'OTHER', label: 'Другая' },
];

export const DEFAULT_MULTI_VALUE_TYPE = 'WORK';

export type MultiValueKind = 'phone' | 'email';

/** Строки мультиполя Битрикса → записи формы; пустые значения отбрасываются. */
export const toMultiValues = (raw: RawMultiField[] | null | undefined): ContactMultiValue[] =>
    (Array.isArray(raw) ? raw : [])
        .filter(item => (item?.VALUE ?? '').trim() !== '')
        .map(item => ({
            id: item.ID === undefined || item.ID === null ? null : String(item.ID),
            value: item.VALUE ?? '',
            type: item.VALUE_TYPE ?? '',
        }));

/** Пустая строка для нового значения. */
export const blankMultiValue = (
    type: string = DEFAULT_MULTI_VALUE_TYPE,
): ContactMultiValue => ({ id: null, value: '', type });

/** Значение первой записи: его показывает ячейка таблицы. */
export const primaryValue = (list: readonly ContactMultiValue[]): string =>
    list[0]?.value ?? '';

/**
 * Записать значение первой строки: сохраняются её id и подтип, остальные
 * строки не трогаются. Пустого списка нет, а значение есть: добавляется
 * новая строка с подтипом по умолчанию.
 */
export const withPrimaryValue = (
    list: readonly ContactMultiValue[],
    value: string,
    defaultType: string = DEFAULT_MULTI_VALUE_TYPE,
): ContactMultiValue[] => {
    const [first, ...rest] = list;
    if (!first) return [{ id: null, value, type: defaultType }];
    return [{ ...first, value }, ...rest];
};

/** Сколько записей заполнено. */
export const filledCount = (list: readonly ContactMultiValue[]): number =>
    list.filter(item => item.value.trim() !== '').length;

interface DiffOptions {
    /** Привести значение перед отправкой (телефон без разделителей). */
    normalize?: (value: string) => string;
    /** Подтип для новой записи без подтипа. */
    defaultType?: string;
}

/**
 * Что отправить в `PHONE`/`EMAIL` при правке: только изменения.
 *
 * Правило Битрикса: запись без `ID` добавляется рядом со старой,
 * поэтому правка идёт с `ID`, удаление это `ID` с пустым `VALUE`, а записи,
 * которых нет в запросе, остаются как были.
 *  - запись с id и тем же значением и подтипом пропускается;
 *  - запись с id и новым значением (или подтипом) уходит с id;
 *  - запись с id и пустым значением, а также запись, которой нет в новом
 *    списке, уходит удалением;
 *  - новая запись без id и с непустым значением добавляется;
 *  - новая пустая запись игнорируется.
 *
 * Ничего не изменилось — null: поле в запрос не попадает.
 */
export const diffMultiValues = (
    current: readonly ContactMultiValue[],
    next: readonly ContactMultiValue[],
    options: DiffOptions = {},
): ContactMultiFieldWrite[] | null => {
    const normalize = options.normalize ?? ((value: string) => value);
    const defaultType = options.defaultType ?? DEFAULT_MULTI_VALUE_TYPE;
    const currentById = new Map<string, ContactMultiValue>();
    for (const item of current) {
        if (item.id !== null) currentById.set(item.id, item);
    }

    const writes: ContactMultiFieldWrite[] = [];
    const keptIds = new Set<string>();

    for (const item of next) {
        const value = item.value.trim();

        if (item.id === null) {
            if (value) {
                writes.push({
                    VALUE: normalize(value),
                    VALUE_TYPE: item.type || defaultType,
                });
            }
            continue;
        }

        keptIds.add(item.id);
        const old = currentById.get(item.id);
        if (!value) {
            writes.push({ ID: item.id, VALUE: '' });
            continue;
        }
        if (old && old.value === value && old.type === item.type) continue;
        writes.push({
            ID: item.id,
            VALUE: old && old.value === value ? value : normalize(value),
            VALUE_TYPE: item.type || old?.type || defaultType,
        });
    }

    for (const item of current) {
        if (item.id !== null && !keptIds.has(item.id)) {
            writes.push({ ID: item.id, VALUE: '' });
        }
    }

    return writes.length ? writes : null;
};

/** Записи для создания: заполненные, телефон без разделителей. */
export const multiValuesForCreate = (
    list: readonly ContactMultiValue[],
    kind: MultiValueKind,
): ContactMultiFieldWrite[] | undefined => {
    const writes = list
        .map(item => ({ ...item, value: item.value.trim() }))
        .filter(item => item.value !== '')
        .map(item => ({
            VALUE: kind === 'phone' ? normalizePhone(item.value) : item.value,
            VALUE_TYPE: item.type || DEFAULT_MULTI_VALUE_TYPE,
        }));
    return writes.length ? writes : undefined;
};

/** Список с заменённой записью. */
export const replaceValueAt = (
    list: readonly ContactMultiValue[],
    index: number,
    next: ContactMultiValue,
): ContactMultiValue[] => list.map((item, at) => (at === index ? next : item));

/** Список без записи. */
export const removeValueAt = (
    list: readonly ContactMultiValue[],
    index: number,
): ContactMultiValue[] => list.filter((_item, at) => at !== index);

/** Список с новой пустой записью в конце. */
export const appendBlankValue = (
    list: readonly ContactMultiValue[],
): ContactMultiValue[] => [...list, blankMultiValue()];
