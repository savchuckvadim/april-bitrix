import type { AppThunk } from '@/modules/app/model/store';
// прямыми путями: баррель экрана КП тянет UI, здесь нужны селекторы
import { selectDealInvoiceNumber, selectDealInvoiceNumberOwner } from '../../offer-document/lib/select-invoice';
import { selectServiceSmartId } from '../../service-offer/model/ServiceOfferSlice';
import { selectOpenPeriod } from '../../service-offer/model/period-fields.selectors';
import { SnapshotHelper } from '../lib/api/snapshot-helper';
import { pendingProviderSync } from '../lib/provider-syncs.util';
import { parseSnapshotV2 } from '../lib/v2/serialize';
import { recordedInvoiceNumberOwner } from '../lib/recorded-invoice-owner.util';
import { isJournalOwnedNumber, snapshotActions } from './SnapshotSlice';

const snapshotHelper = new SnapshotHelper();

/** Чей номер сделки, помнит только запись сервера: слепок при входе не прочитался или владелец — догадка. */
const confirmByRecord = (): AppThunk<Promise<void>> => async (dispatch, getState) => {
    const { domain, dealId } = getState().app;
    const number = selectDealInvoiceNumber(getState()).trim();
    const period = selectOpenPeriod(getState());
    const serviceSmartId = selectServiceSmartId(getState());
    // у следующего периода без элемента смарта записи ещё нет
    if (!domain || !dealId || (period === 'smart' && !serviceSmartId)) return;
    try {
        const record = await snapshotHelper.readOwnDealSnapshot(domain, dealId, serviceSmartId);
        const recorded = parseSnapshotV2(record?.rows);
        const providerId = recorded && recordedInvoiceNumberOwner(number, recorded);
        const isKept =
            getState().app.dealId === dealId &&
            selectOpenPeriod(getState()) === period &&
            selectDealInvoiceNumber(getState()).trim() === number;
        // журнал счетов главнее записи: пока она читалась, он мог назвать владельца
        const isJournalOwned = isJournalOwnedNumber(getState().snapshot, dealId, number);
        if (providerId && isKept && !isJournalOwned) dispatch(snapshotActions.invoiceNumberOwned({ number, providerId }));
    } catch (error) {
        console.warn('snapshot: владелец номера счёта по записи не проверен', error);
    }
};

/**
 * Перед полным сохранением слепка: оно кладёт в запись нового поставщика, и
 * номер, чей владелец ещё выясняется, достался бы ему. Ждём незаконченную смену
 * поставщика и сверяем догадку с записью, пока её не перекрыли. null — выяснять
 * нечего, сохранение идёт сразу.
 */
export const settleInvoiceOwner = (): AppThunk<Promise<void> | null> => (dispatch, getState) => {
    const { domain, dealId } = getState().app;
    if (!domain || !dealId) return null;
    const isUnconfirmed = (): boolean => {
        const state = getState();
        if (!selectDealInvoiceNumber(state).trim()) return false;
        const isUnread = state.snapshot.status === 'error' && !selectDealInvoiceNumberOwner(state);
        return isUnread || state.snapshot.isInvoiceOwnerGuessed;
    };
    const sync = pendingProviderSync(domain, dealId);
    if (!sync && !isUnconfirmed()) return null;
    return (async () => {
        await sync;
        if (isUnconfirmed()) await dispatch(confirmByRecord());
    })();
};
