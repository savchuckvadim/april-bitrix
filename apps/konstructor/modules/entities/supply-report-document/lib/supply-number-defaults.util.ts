import type { SupplyFormItem } from '../model/dto';
import { selectValueOf, textValueOf } from './supply-form.util';

/** Поле «Дата и номер» зависимой группы: какому триггеру («Создавался ли …») оно принадлежит. */
export const SUPPLY_NUMBER_FIELD_BY_TRIGGER: Readonly<Record<string, string>> = {
    is_contract_done: 'contract_number',
    is_invoice_done: 'invoice_number',
};

/** Подсказка в поле «Дата и номер»: бэк хранит дату и номер одной строкой. */
export const SUPPLY_NUMBER_PLACEHOLDER = 'Например: № 245 от 01.12.2026';

/** Подсказка для поля формы по коду; у остальных полей её нет. */
export const supplyFieldPlaceholder = (code: string): string | undefined =>
    Object.values(SUPPLY_NUMBER_FIELD_BY_TRIGGER).includes(code) ? SUPPLY_NUMBER_PLACEHOLDER : undefined;

/** Откуда берётся номер для подстановки: что уже есть в сделке и что менеджер ввёл на экране договора. */
export interface SupplyNumberSources {
    /** Номер договора из поля сделки; пусто — поля нет или оно не заполнено */
    dealContractNumber: string;
    /** Номер договора, введённый на экране «Договор» (в сделку не пишется) */
    enteredContractNumber: string;
    /** Номер счёта из поля сделки `invoice_number`, если он годится текущему поставщику */
    dealInvoiceNumber: string;
}

/** Номер по умолчанию для поля группы: сделка важнее набранного на экране; ничего нет — ''. */
export const defaultSupplyNumber = (numberCode: string, sources: SupplyNumberSources): string => {
    if (numberCode === 'contract_number') return sources.dealContractNumber.trim() || sources.enteredContractNumber.trim();
    if (numberCode === 'invoice_number') return sources.dealInvoiceNumber.trim();
    return '';
};

export interface SupplyValuePatch {
    code: string;
    value: string;
}

/**
 * Подстановка номера при ответе «Да» у триггера группы. Ставится только в
 * пустое поле: введённое менеджером не затирается. Нечего подставлять,
 * ответ «Нет» или группа без поля номера — null.
 */
export const supplyNumberDefaultPatch = (
    items: readonly SupplyFormItem[],
    triggerCode: string,
    sources: SupplyNumberSources,
): SupplyValuePatch | null => {
    const numberCode = SUPPLY_NUMBER_FIELD_BY_TRIGGER[triggerCode];
    if (!numberCode) return null;
    const trigger = items.find(item => item.code === triggerCode);
    if (!trigger || selectValueOf(trigger)?.code !== 'yes') return null;
    const target = items.find(item => item.code === numberCode);
    if (!target || textValueOf(target).trim()) return null;
    const value = defaultSupplyNumber(numberCode, sources);
    return value ? { code: numberCode, value } : null;
};

/**
 * Подстановка номера при открытии формы: группа, которая сохранена с ответом
 * «Да», получает номер в пустое поле «Дата и номер». Сохранённый номер
 * остаётся как есть.
 */
export const withSupplyNumberDefaults = (
    items: readonly SupplyFormItem[],
    sources: SupplyNumberSources,
): SupplyFormItem[] =>
    Object.keys(SUPPLY_NUMBER_FIELD_BY_TRIGGER).reduce<SupplyFormItem[]>((current, triggerCode) => {
        const patch = supplyNumberDefaultPatch(current, triggerCode, sources);
        return patch
            ? current.map(item => (item.code === patch.code ? { ...item, value: patch.value } : item))
            : current;
    }, [...items]);
