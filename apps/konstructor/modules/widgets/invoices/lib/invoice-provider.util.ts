import type { DealInvoice } from '@/modules/entities/deal-invoice';
import type { Provider } from '@/modules/entities/provider';

/** Фильтр по поставщику: все счета или счета одного поставщика (ключ invoiceProviderKey). */
export const ALL_PROVIDERS = 'all';

/** Подпись счёта без поставщика в фильтре. */
export const NO_PROVIDER_LABEL = 'Поставщик не указан';

/** Ключ счетов без поставщика (старые записи журнала). */
const NO_PROVIDER_KEY = 'none';

/** Пометка налога у строки счёта. */
export type InvoiceTaxLabel = 'с налогом' | 'без налога';

/** Код вида договора «лицензия» (service | abon | lic | key): налог к нему не применяется. */
const LIC_CONTRACT = 'lic';

export interface InvoiceProviderOption {
    key: string;
    label: string;
}

type InvoiceProviderFields = Pick<DealInvoice, 'providerName' | 'providerInn'>;

const text = (value: string | null | undefined): string => value?.trim() ?? '';

/**
 * Ключ поставщика счёта для фильтра: название, как оно напечатано; без
 * названия — ИНН; нет обоих — «не указан».
 */
export const invoiceProviderKey = (invoice: InvoiceProviderFields): string => {
    const name = text(invoice.providerName);
    if (name) return `name:${name}`;
    const inn = text(invoice.providerInn);
    return inn ? `inn:${inn}` : NO_PROVIDER_KEY;
};

/** Название поставщика для строки счёта; не указан — null. */
export const invoiceProviderName = (invoice: InvoiceProviderFields): string | null =>
    text(invoice.providerName) || null;

const optionLabel = (invoice: InvoiceProviderFields): string => {
    const inn = text(invoice.providerInn);
    return invoiceProviderName(invoice) ?? (inn ? `ИНН ${inn}` : NO_PROVIDER_LABEL);
};

/** Поставщики счетов сделки для фильтра, в порядке первого появления в списке. */
export const invoiceProviderOptions = (invoices: readonly InvoiceProviderFields[]): InvoiceProviderOption[] => {
    const options = new Map<string, InvoiceProviderOption>();
    for (const invoice of invoices) {
        const key = invoiceProviderKey(invoice);
        if (!options.has(key)) options.set(key, { key, label: optionLabel(invoice) });
    }
    return [...options.values()];
};

/**
 * Фильтр нужен, когда счета выставлены на разных поставщиков. Счета без
 * поставщика за второго поставщика не считаются.
 */
export const hasManyInvoiceProviders = (options: readonly InvoiceProviderOption[]): boolean =>
    options.filter(option => option.key !== NO_PROVIDER_KEY).length > 1;

/**
 * Действующий фильтр: выбранный поставщик, пока он есть среди счетов и фильтр
 * нужен (hasManyInvoiceProviders); иначе «все».
 */
export const effectiveProviderFilter = (selected: string, options: readonly InvoiceProviderOption[]): string =>
    hasManyInvoiceProviders(options) && options.some(option => option.key === selected) ? selected : ALL_PROVIDERS;

/** Счета выбранного поставщика; «все» — список как есть. */
export const filterInvoicesByProvider = <T extends InvoiceProviderFields>(invoices: readonly T[], filter: string): T[] =>
    filter === ALL_PROVIDERS ? [...invoices] : invoices.filter(invoice => invoiceProviderKey(invoice) === filter);

/**
 * Поставщик счёта среди поставщиков портала: по ИНН и названию. ИНН у счёта
 * есть — кандидаты с тем же ИНН (у одного юрлица бывает несколько поставщиков,
 * с налогом и без), среди нескольких решает название; ИНН нет — по названию.
 * Ровно один кандидат — он; ни одного или неоднозначно — null.
 */
export const findInvoiceProvider = (invoice: InvoiceProviderFields, providers: readonly Provider[]): Provider | null => {
    const inn = text(invoice.providerInn);
    const name = text(invoice.providerName);
    let candidates = inn ? providers.filter(provider => text(provider.rq?.inn) === inn) : [...providers];
    if (!inn && !name) return null;
    if (name && (candidates.length > 1 || !inn)) {
        candidates = candidates.filter(provider => text(provider.name) === name);
    }
    return candidates.length === 1 ? (candidates[0] ?? null) : null;
};

/**
 * Пометка налога у счёта: налог есть, когда у поставщика счёта налог и
 * договор не лицензионный. Поставщика нет в списке портала — пометки нет.
 */
export const invoiceTaxLabel = (
    invoice: InvoiceProviderFields & Pick<DealInvoice, 'contractType'>,
    providers: readonly Provider[],
): InvoiceTaxLabel | null => {
    const provider = findInvoiceProvider(invoice, providers);
    if (!provider) return null;
    return provider.withTax && text(invoice.contractType) !== LIC_CONTRACT ? 'с налогом' : 'без налога';
};
