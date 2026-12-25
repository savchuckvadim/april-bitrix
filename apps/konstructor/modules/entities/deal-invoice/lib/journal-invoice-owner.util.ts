import type { DealInvoice } from '../model';

/** Что журналу нужно от счёта, чтобы назвать его поставщика. */
export type JournalOwnerInvoice = Pick<DealInvoice, 'number' | 'version' | 'status' | 'providerInn' | 'providerName'>;

/** Поставщик портала, каким его видит сопоставление: id (agents.id) и реквизиты. */
export interface JournalOwnerProvider {
    id: string;
    rq: {
        inn: string | null;
        fullname: string | null;
        name: string | null;
    } | null;
}

const isLive = (invoice: JournalOwnerInvoice): boolean => invoice.status !== 'cancelled';

const innOf = (value: string | null | undefined): string => value?.trim() ?? '';

/**
 * Название поставщика так, как его пишет в счёт бэк: `rq.fullname || rq.name`
 * (konstructor-invoice.service, refsOf). Пробелы по краям не важны.
 */
export const journalProviderName = (rq: JournalOwnerProvider['rq']): string => (rq?.fullname || rq?.name || '').trim();

/**
 * Счёт журнала под номером сделки: последняя (старшая) не аннулированная
 * версия, при равных версиях — первая в списке (журнал отдаёт свежие первыми).
 * Номера нет, все версии аннулированы или живые версии номера принадлежат
 * разным ИНН (у двух поставщиков совпал номер) — null: чей номер, неизвестно.
 */
export const latestLiveInvoiceOf = <T extends JournalOwnerInvoice>(
    dealNumber: string,
    invoices: readonly T[],
): T | null => {
    const number = dealNumber.trim();
    if (!number) return null;
    const live = invoices.filter(invoice => isLive(invoice) && invoice.number.trim() === number);
    const latest = live.reduce<T | null>((best, invoice) => (!best || invoice.version > best.version ? invoice : best), null);
    if (!latest) return null;
    const inn = innOf(latest.providerInn);
    return live.every(invoice => innOf(invoice.providerInn) === inn) ? latest : null;
};

/** Id единственного подошедшего; никого или несколько — null. */
const onlyId = (matched: readonly JournalOwnerProvider[]): string | null =>
    matched.length === 1 ? (matched[0]?.id ?? null) : null;

/**
 * Поставщик портала, выставивший счёт: по ИНН, а когда ИНН у нескольких —
 * ещё и по названию реквизитов, как его пишет бэк. Нет ИНН в счёте, никто не
 * подошёл или подошли несколько — null: однозначно не опознан.
 */
export const providerOfInvoice = (
    invoice: Pick<JournalOwnerInvoice, 'providerInn' | 'providerName'>,
    providers: readonly JournalOwnerProvider[],
): string | null => {
    const inn = innOf(invoice.providerInn);
    if (!inn) return null;
    const byInn = providers.filter(provider => innOf(provider.rq?.inn) === inn);
    if (byInn.length <= 1) return onlyId(byInn);
    const name = invoice.providerName?.trim() ?? '';
    return name ? onlyId(byInn.filter(provider => journalProviderName(provider.rq) === name)) : null;
};

/**
 * Чей номер счёта сделки по журналу счетов: id поставщика портала или null,
 * если журнал однозначно этого не говорит (поведение остаётся прежним).
 */
export const journalInvoiceOwner = (
    dealNumber: string,
    invoices: readonly JournalOwnerInvoice[],
    providers: readonly JournalOwnerProvider[],
): string | null => {
    const invoice = latestLiveInvoiceOf(dealNumber, invoices);
    return invoice ? providerOfInvoice(invoice, providers) : null;
};
