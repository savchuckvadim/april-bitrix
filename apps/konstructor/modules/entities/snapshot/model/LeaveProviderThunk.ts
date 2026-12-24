import { findUfKey } from '@workspace/pbx';
import { appActions } from '@/modules/app/model/AppSlice';
import type { AppThunk } from '@/modules/app/model/store';
import { readDeal } from '../../deal/lib/service/deal-read.service';
// прямыми путями: баррель экрана КП тянет UI, здесь нужны селекторы и чистые правила
import { resolveInvoiceDefaults } from '../../offer-document/lib/document-defaults.util';
import { INVOICE_DEAL_FIELD_CODE } from '../../offer-document/lib/invoice-deal-field.util';
import { selectDealInvoiceNumber, selectDealInvoiceNumberOwner } from '../../offer-document/lib/select-invoice';
import { readStoredInvoiceOwners } from '../lib/invoice-owner-storage.util';
import { enqueueProviderSync } from '../lib/provider-syncs.util';
import { persistDealProvider, rememberDealInvoiceOwner } from './InvoiceOwnerThunk';
import { snapshotActions } from './SnapshotSlice';

/**
 * Номер счёта из Битрикса → сделка в сторе. Счёт могли выдать в другой вкладке
 * или на другом компьютере, а ответ на выдачу здесь — потеряться: вкладка видит
 * прежний номер. Владелец нового для неё номера — из браузера (соседняя вкладка),
 * иначе догадка `providerId`; запись сервера догадку поправит (persistDealProvider).
 * Номер сменился здесь, пока шло чтение, — прочитанный уже прежний.
 *
 * false — сделка не прочиталась и со второго раза, номер мог устареть.
 */
const refreshDealNumber =
    (providerId: string): AppThunk<Promise<boolean>> =>
    async (dispatch, getState) => {
        const { app, portal } = getState();
        const { domain, dealId } = app;
        const dealFields = portal.current?.bitrixDeal?.bitrixfields ?? null;
        const fieldKey = findUfKey(dealFields, INVOICE_DEAL_FIELD_CODE.invoiceNumber);
        if (!domain || !dealId || !fieldKey) return true;

        const knownNumber = selectDealInvoiceNumber(getState());
        const deal = (await readDeal(dealId)) ?? (await readDeal(dealId));
        if (!deal) return false;
        const number = resolveInvoiceDefaults({ deal, dealFields }).invoiceNumber.trim();
        const isKept = getState().app.dealId === dealId && selectDealInvoiceNumber(getState()) === knownNumber;
        if (!isKept || number === knownNumber.trim()) return true;

        dispatch(appActions.patchDeal({ [fieldKey]: number }));
        const stored = readStoredInvoiceOwners(domain, dealId);
        dispatch(snapshotActions.invoiceOwnersRemembered(stored));
        if (!number) return true;
        const owner = stored.find(pair => pair.number === number);
        dispatch(
            snapshotActions.invoiceNumberClaimed({ number, providerId: owner?.providerId ?? providerId, isGuess: !owner }),
        );
        return true;
    };

/**
 * Поставщика сделки сменили с `providerId` → он и пара «номер — поставщик»
 * уходят в слепок. Перед записью номер сверяется со сделкой. Смены идут по
 * порядку, сохранение сделки их ждёт (settleInvoiceOwner).
 */
export const syncDealProvider =
    (providerId: string): AppThunk<Promise<void>> =>
    async (dispatch, getState) => {
        const { domain, dealId } = getState().app;
        if (!domain || !dealId) return;
        const isSameDeal = (): boolean => getState().app.domain === domain && getState().app.dealId === dealId;
        await enqueueProviderSync(domain, dealId, async () => {
            if (!isSameDeal()) return;
            const isNumberFresh = await dispatch(refreshDealNumber(providerId));
            if (isSameDeal()) await dispatch(persistDealProvider({ isNumberFresh }));
        });
    };

/**
 * Менеджер ушёл от поставщика `providerId` → номер сделки, чей поставщик
 * неизвестен, остаётся за ним. Пара сначала ложится в браузер: вкладку могут
 * закрыть, пока читается сделка.
 */
export const leaveDealProvider =
    (providerId: string): AppThunk<Promise<void>> =>
    async (dispatch, getState) => {
        const state = getState();
        const number = selectDealInvoiceNumber(state).trim();
        if (number && !selectDealInvoiceNumberOwner(state)) {
            dispatch(snapshotActions.invoiceNumberClaimed({ number, providerId }));
        }
        dispatch(rememberDealInvoiceOwner());
        await dispatch(syncDealProvider(providerId));
    };
