import type { AppThunk, RootState } from '@/modules/app/model/store';
// прямыми путями: баррели тянут UI и хуки, здесь нужны селекторы, хелпер и чистое правило
import { DealInvoiceHelper } from '../../deal-invoice/lib/api/deal-invoice-helper';
import { journalInvoiceOwner, type JournalOwnerInvoice } from '../../deal-invoice/lib/journal-invoice-owner.util';
import { selectDealInvoiceNumber, selectDealInvoiceNumberOwner } from '../../offer-document/lib/select-invoice';
import { selectIsSnapshotSettled, snapshotActions } from './SnapshotSlice';

const journal = new DealInvoiceHelper();

/**
 * Номер счёта сделки, чьего поставщика спрашиваем у журнала счетов: номер в
 * сделке есть, слепок разобран (запись не придёт после ответа журнала),
 * список поставщиков пришёл. Настройку портала не смотрим: журнал ведётся и
 * при счетах конструктора, и при счетах 1С, а выключенный отдаёт пустой
 * список без ошибки. Есть ли у номера пара — не важно: журнал главнее и
 * пары, и догадки. Иначе null: спрашивать незачем или рано.
 */
export const selectJournalInvoiceNumber = (state: RootState): string | null => {
    const { domain, dealId } = state.app;
    const { status, items } = state.documentProvider;
    if (!domain || !dealId) return null;
    if (!selectIsSnapshotSettled(state) || status !== 'ready' || !items.length) return null;
    return selectDealInvoiceNumber(state).trim() || null;
};

/** Сделка, для которой прочитан журнал. */
export interface JournalScope {
    domain: string;
    dealId: number;
}

/**
 * Журнал сделки назвал поставщика номера → он и есть владелец. Отметка
 * «подтверждено журналом» ставится всегда: запись слепка, прочитанная позже,
 * владельца уже не перебьёт. Владелец другой или был догадкой — пара ложится
 * как подтверждённая (invoiceNumberOwned): в стор, а слушатель пары пишет её
 * в браузер и слепок. Владелец тот же — больше ничего. Сделку сменили или
 * журнал однозначно не опознал поставщика — ничего не меняется. true — журнал
 * назвал поставщика.
 */
export const adoptJournalInvoiceOwner =
    (invoices: readonly (JournalOwnerInvoice & { dealId: number })[], scope: JournalScope): AppThunk<boolean> =>
    (dispatch, getState) => {
        const state = getState();
        const number = selectJournalInvoiceNumber(state);
        if (!number || state.app.domain !== scope.domain || state.app.dealId !== scope.dealId) return false;
        const own = invoices.filter(invoice => invoice.dealId === scope.dealId);
        const providerId = journalInvoiceOwner(number, own, state.documentProvider.items);
        if (!providerId) return false;

        const { invoiceNumberOwner, isInvoiceOwnerGuessed } = state.snapshot;
        const isGuess = isInvoiceOwnerGuessed && invoiceNumberOwner?.number === number;
        dispatch(snapshotActions.invoiceOwnerJournalConfirmed({ dealId: scope.dealId, number }));
        if (isGuess || selectDealInvoiceNumberOwner(state) !== providerId) {
            dispatch(snapshotActions.invoiceNumberOwned({ number, providerId }));
        }
        return true;
    };

/**
 * Чей номер сделки, спрашиваем у журнала счетов: зовут только экраны КП и
 * счёта, на старте приложения запроса нет. Журнал для основного потока
 * внешний: экран его не ждёт, сбой оставляет прежнее поведение.
 */
export const resolveInvoiceOwnerByJournal = (): AppThunk<Promise<void>> => async (dispatch, getState) => {
    const state = getState();
    const { domain, dealId } = state.app;
    if (!domain || !dealId || !selectJournalInvoiceNumber(state)) return;
    try {
        const invoices = await journal.list({ domain, dealId });
        dispatch(adoptJournalInvoiceOwner(invoices, { domain, dealId }));
    } catch (error) {
        console.warn('snapshot: журнал счетов не прочитан, поставщик номера счёта прежний', error);
    }
};
