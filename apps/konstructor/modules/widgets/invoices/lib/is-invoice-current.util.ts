import type { DealInvoice } from '@/modules/entities/deal-invoice';

/** Строка набора, приведённая к виду строки счёта. */
export interface CompareRow {
    name: string;
    quantity: number;
    sum: number;
}

/** Набор варианта в виде, в каком его печатает счёт: строки, итог и главная строка варианта. */
export interface CompareSet {
    rows: readonly CompareRow[];
    sum: number;
    /** Название поставки главной строки; null — определить нельзя, поле в сравнении не участвует. */
    supplyTitle?: string | null;
    /** Вид договора главной строки; null — определить нельзя, поле в сравнении не участвует. */
    contractType?: string | null;
}

/**
 * Состав счёта относительно нынешнего набора его варианта:
 * - `current` — совпал;
 * - `differs` — состав отличается;
 * - `unknown` — сравнить не с чем, метки нет.
 */
export type InvoiceFreshness = 'current' | 'differs' | 'unknown';

type InvoiceContent = Pick<DealInvoice, 'rows' | 'sum' | 'supplyTitle' | 'contractType'>;

const cents = (value: number): number => Math.round(value * 100);

const normalizeText = (text: string): string => text.trim().toLowerCase();

/** Строки без названия бэк отбрасывает при чтении журнала, поэтому и мы не сравниваем их ни с одной стороны. */
const namedRows = (rows: readonly CompareRow[]): CompareRow[] =>
    rows.filter(row => row.name.trim() !== '');

/** Ключ строки: название без регистра и краевых пробелов, количество, сумма до копеек. */
const rowKey = (row: CompareRow): string =>
    `${normalizeText(row.name)}\u0000${row.quantity}\u0000${cents(row.sum)}`;

const sortedKeys = (rows: readonly CompareRow[]): string[] => rows.map(rowKey).sort();

/** Поле главной строки расходится, только когда известно с обеих сторон. */
const textDiffers = (left: string | null | undefined, right: string | null | undefined): boolean => {
    const a = left?.trim() ?? '';
    const b = right?.trim() ?? '';
    return a !== '' && b !== '' && normalizeText(a) !== normalizeText(b);
};

/**
 * Совпадает ли состав счёта с набором. Порядок строк не различается; итог
 * сходится с допуском в копейку; поставка и вид договора сверяются, когда они
 * известны и у счёта, и у набора. Пустой состав с любой стороны сравнивать не
 * даёт (`unknown`): ложная метка «отличается» хуже её отсутствия.
 */
export const getInvoiceFreshness = (
    invoice: InvoiceContent,
    current: CompareSet | null,
): InvoiceFreshness => {
    if (!current) return 'unknown';
    const invoiceRows = namedRows(invoice.rows);
    const currentRows = namedRows(current.rows);
    if (invoiceRows.length === 0 || currentRows.length === 0) return 'unknown';
    if (invoiceRows.length !== currentRows.length) return 'differs';
    if (Math.abs(cents(invoice.sum) - cents(current.sum)) > 1) return 'differs';
    if (textDiffers(invoice.supplyTitle, current.supplyTitle)) return 'differs';
    if (textDiffers(invoice.contractType, current.contractType)) return 'differs';
    const left = sortedKeys(invoiceRows);
    const right = sortedKeys(currentRows);
    return left.every((key, index) => key === right[index]) ? 'current' : 'differs';
};

/**
 * Метка для строки списка. Заменённой версии метки нет (под номером есть
 * новая), аннулированному счёту тоже (он уже не действует).
 */
export const resolveInvoiceFreshness = (
    invoice: DealInvoice,
    resolveCurrentSet: (invoice: DealInvoice) => CompareSet | null,
): InvoiceFreshness =>
    invoice.superseded || invoice.status === 'cancelled'
        ? 'unknown'
        : getInvoiceFreshness(invoice, resolveCurrentSet(invoice));
