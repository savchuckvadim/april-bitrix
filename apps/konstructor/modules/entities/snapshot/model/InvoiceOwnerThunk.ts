import type { AppThunk } from '@/modules/app/model/store';
// прямыми путями: баррель экрана КП тянет UI, здесь нужны селекторы
import {
    selectDealInvoiceNumber,
    selectDealInvoiceNumberOwner,
    selectDealInvoiceOwnerPair,
} from '../../offer-document/lib/select-invoice';
import { selectServiceSmartId } from '../../service-offer/model/ServiceOfferSlice';
import { selectOpenPeriod } from '../../service-offer/model/period-fields.selectors';
import { SnapshotHelper } from '../lib/api/snapshot-helper';
import { storeInvoiceOwner } from '../lib/invoice-owner-storage.util';
import { recordedInvoiceNumberOwner } from '../lib/recorded-invoice-owner.util';
import { snapshotWritesOf } from '../lib/snapshot-writes.util';
import { parseSnapshotV2 } from '../lib/v2/serialize';
import {
    isSameInvoiceNumberOwner,
    readInvoiceNumberOwner,
    toSnapshotProvider,
    withDealProvider,
} from '../lib/v2/snapshot-provider.util';
import { isJournalOwnedNumber, snapshotActions } from './SnapshotSlice';
import type { InvoiceNumberOwner } from './types';

const snapshotHelper = new SnapshotHelper();

/** Пара «номер счёта — поставщик» → браузер; догадка не пишется, пока её не проверили по записи сервера. */
export const rememberDealInvoiceOwner = (): AppThunk => (_dispatch, getState) => {
    const state = getState();
    const { domain, dealId } = state.app;
    const owner = selectDealInvoiceOwnerPair(state);
    if (domain && dealId && owner && !state.snapshot.isInvoiceOwnerGuessed) storeInvoiceOwner(domain, dealId, owner);
};

export interface PersistDealProviderOptions {
    /**
     * Номер в сторе — тот, что в сделке сейчас. false — сделка не прочиталась:
     * запись может знать более новый номер, поэтому её поставщик и пара с другим
     * номером остаются на месте.
     */
    isNumberFresh?: boolean;
}

/**
 * Поставщик сделки и пара «номер счёта — поставщик» → слепок открытого периода:
 * самой сделки, а в следующем периоде отдела сервиса — его собственная запись.
 * Запись перечитывается с сервера, и меняются в ней только они: сборка,
 * черновики и время сохранения остаются прежними, несохранённые правки менеджера
 * в неё не попадают. Элемента следующего периода ещё нет — записи тоже: пара
 * остаётся в браузере и уходит с первым сохранением периода. Статус сохранения не трогается, поэтому варианты на эту запись
 * не отвечают.
 *
 * Поставщик нужен рядом с парой: номер, которого в паре нет, при входе считается
 * номером поставщика записи (dealInvoiceNumberOwner). Пока чей номер сделки,
 * неизвестно, поставщик не пишется: номер молча достался бы новому.
 *
 * Пара сразу ложится и в браузер: записи на сервере может не быть, она может
 * быть v1, запрос может не дойти. На сервер она уйдёт со следующим сохранением
 * сделки. Догадке перечить некому, если записи нет: тогда в браузер идёт и она.
 * Сделка, поставщик и пара берутся на момент вызова.
 */
export const persistDealProvider =
    ({ isNumberFresh = true }: PersistDealProviderOptions = {}): AppThunk<Promise<void>> =>
    async (dispatch, getState) => {
        const state = getState();
        const { domain, dealId } = state.app;
        if (!domain || !dealId) return;
        const owner = selectDealInvoiceOwnerPair(state);
        const isGuess = state.snapshot.isInvoiceOwnerGuessed;
        const isOwnerClear =
            isNumberFresh &&
            state.portal.status === 'succeeded' &&
            (!selectDealInvoiceNumber(state).trim() || selectDealInvoiceNumberOwner(state) !== null);
        const provider = isOwnerClear ? toSnapshotProvider(state.documentProvider.current) : null;
        dispatch(rememberDealInvoiceOwner());
        if (!owner && !provider) return;
        const period = selectOpenPeriod(state);
        const serviceSmartId = selectServiceSmartId(state);
        if (period === 'smart' && !serviceSmartId) return;

        /**
         * Догадка вызова, если она всё ещё догадка: пока читалась запись, пару в
         * сторе не сменили и не подтвердили, а журнал счетов номер не отметил
         * (он главнее записи). Иначе null: решать за неё уже поздно.
         */
        const pendingGuess = (): InvoiceNumberOwner | null => {
            const { app, snapshot } = getState();
            if (!owner || !isGuess || app.dealId !== dealId || !snapshot.isInvoiceOwnerGuessed) return null;
            if (selectOpenPeriod(getState()) !== period) return null;
            if (!isSameInvoiceNumberOwner(snapshot.invoiceNumberOwner, owner)) return null;
            return isJournalOwnedNumber(snapshot, dealId, owner.number) ? null : owner;
        };

        /** Запись помнит другого владельца номера: догадка уступает, запись допишет слушатель пары. */
        const yieldGuess = (providerId: string): void => {
            const guess = pendingGuess();
            if (guess) dispatch(snapshotActions.invoiceNumberOwned({ number: guess.number, providerId }));
        };

        try {
            await snapshotWritesOf(domain, dealId).amend(
                () => snapshotHelper.readOwnDealSnapshot(domain, dealId, serviceSmartId),
                record => {
                    const recorded = parseSnapshotV2(record?.rows);
                    if (!recorded) {
                        // записи нет, перечить догадке некому: в браузер, если её не сменили, пока шло чтение
                        const guess = pendingGuess();
                        if (guess) storeInvoiceOwner(domain, dealId, guess);
                        return null;
                    }
                    const recordedOwner = readInvoiceNumberOwner(recorded);
                    const knownId = owner && isGuess ? recordedInvoiceNumberOwner(owner.number, recorded) : null;
                    if (knownId && knownId !== owner?.providerId) {
                        yieldGuess(knownId);
                        return null;
                    }
                    const isNewerRecorded = !isNumberFresh && recordedOwner !== null && recordedOwner.number !== owner?.number;
                    const amended = withDealProvider(recorded, provider, isNewerRecorded ? null : owner);
                    return (
                        amended &&
                        snapshotHelper.amendOwnDealSnapshot({
                            ...amended,
                            // слепок, скопированный из другой сделки, хранит внутри её номер, период и автора
                            domain,
                            dealId,
                            serviceSmartId,
                            userId: record?.userId ?? recorded.userId,
                        })
                    );
                },
            );
        } catch (error) {
            console.warn('snapshot: поставщик номера счёта не записан, уйдёт со следующим сохранением сделки', error);
        }
    };
