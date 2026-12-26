import type { DirtyVariantChoice, InvoiceIssuePlan } from './invoice-issue-plan.util';

/** Номер в поле формы, который ввёл менеджер или закрепило нажатие, и поставщик, при котором его взяли. */
export interface TypedInvoiceNumber {
    value: string;
    providerId: string | null;
    /**
     * Номер закрепила кнопка: он ушёл с её нажатием, менеджер его не вводил.
     * Какая из двух кнопок выбора; null — кнопка была одна. Поля нет — номер
     * ввёл менеджер, он уходит с любой кнопкой.
     */
    pinnedBy?: DirtyVariantChoice | null;
}

export interface ShownInvoiceNumberInput {
    typed: TypedInvoiceNumber | null;
    /** Текущий поставщик */
    providerId: string | null;
    plan: InvoiceIssuePlan;
    /** Номер сделки или экрана КП (selectInitialInvoiceNumber) */
    initialNumber: string;
    /**
     * Состав отмеченных наборов разошёлся с прежним счётом варианта: при
     * «Изменить текущий вариант» прежний номер занят другим составом.
     */
    isCompositionChanged?: boolean;
    /** Какой из двух кнопок выбора отправляют; null — кнопка одна */
    pressed?: DirtyVariantChoice | null;
}

/**
 * Закреплённое нажатием годится той же кнопке. Когда кнопка осталась одна
 * (сборка записана), это повтор того нажатия: номер тот же. Введённое
 * менеджером годится любой кнопке. У другого поставщика свой нумератор: ввод
 * при прежнем не годится никому.
 */
const isTypedFor = (typed: TypedInvoiceNumber, providerId: string | null, pressed: DirtyVariantChoice | null): boolean =>
    typed.providerId === providerId && (typed.pinnedBy === undefined || pressed === null || typed.pinnedBy === pressed);

/**
 * Номер, который уходит с кнопкой. Свой (введённый или закреплённый нажатием) —
 * он. Иначе новый вариант начинается с пустого номера: тот же номер и состав
 * перетащили бы прежний счёт в новый вариант. «Изменить текущий вариант» с другим
 * составом отмеченных наборов тоже уходит с пустым номером: нумератор даст новый,
 * прежний счёт аннулируется по отметке. Остальное — номер сделки.
 */
export const shownInvoiceNumber = ({
    typed,
    providerId,
    plan,
    initialNumber,
    isCompositionChanged = false,
    pressed = null,
}: ShownInvoiceNumberInput): string => {
    if (typed && isTypedFor(typed, providerId, pressed)) return typed.value;
    if (plan === 'new-variant') return '';
    return plan === 'update-current' && isCompositionChanged ? '' : initialNumber;
};

/**
 * Закрепить номер, ушедший с нажатием: после записи сборки план формы меняется,
 * а поле и повтор не должны. Введённое менеджером при этом поставщике остаётся
 * как есть; прежнее закрепление заменяется.
 */
export const pinTypedNumber = (
    typed: TypedInvoiceNumber | null,
    sent: string,
    providerId: string | null,
    pressed: DirtyVariantChoice | null = null,
): TypedInvoiceNumber =>
    typed && typed.pinnedBy === undefined && typed.providerId === providerId
        ? typed
        : { value: sent, providerId, pinnedBy: pressed };

/** Подсказка под полем, когда номер пуст из-за нового состава. */
export const RENUMBER_HINT = 'Состав счёта изменился: номер присвоит нумератор, прежний счёт аннулируется по отметке';
