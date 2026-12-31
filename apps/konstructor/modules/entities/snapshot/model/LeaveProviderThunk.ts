import { findUfKey } from '@workspace/pbx';
import type { AppThunk } from '@/modules/app/model/store';
// прямыми путями: баррель экрана КП тянет UI, здесь нужны селекторы и чистые правила
import { resolveInvoiceDefaults } from '../../offer-document/lib/document-defaults.util';
import { INVOICE_DEAL_FIELD_CODE } from '../../offer-document/lib/invoice-deal-field.util';
import { selectDealInvoiceNumber, selectDealInvoiceNumberOwner } from '../../offer-document/lib/select-invoice';
import { readPeriodEntity } from '../../service-offer/lib/service/period-entity.service';
import { patchPeriodValues } from '../../service-offer/model/PeriodFieldThunk';
import {
    isSamePeriodPlace,
    selectOpenPeriod,
    selectPeriodFields,
    selectPeriodPlace,
} from '../../service-offer/model/period-fields.selectors';
import { readStoredInvoiceOwners } from '../lib/invoice-owner-storage.util';
import { enqueueProviderSync } from '../lib/provider-syncs.util';
import { persistDealProvider, rememberDealInvoiceOwner } from './InvoiceOwnerThunk';
import { snapshotActions } from './SnapshotSlice';

/**
 * Номер счёта из Битрикса → открытый период в сторе (сделка или элемент смарта). Счёт могли выдать в другой вкладке
 * или на другом компьютере, а ответ на выдачу здесь — потеряться: вкладка видит
 * прежний номер. Владелец нового для неё номера — из браузера (соседняя вкладка),
 * иначе догадка `providerId`; запись сервера догадку поправит (persistDealProvider).
 * Номер сменился здесь, пока шло чтение, — прочитанный уже прежний.
 *
 * false — Битрикс не ответил и со второго раза, номер мог устареть.
 */
const refreshDealNumber =
    (providerId: string): AppThunk<Promise<boolean>> =>
    async (dispatch, getState) => {
        const { domain, dealId } = getState().app;
        const place = selectPeriodPlace(getState());
        const fields = selectPeriodFields(getState());
        const fieldKey = findUfKey(fields, INVOICE_DEAL_FIELD_CODE.invoiceNumber);
        if (!domain || !dealId || !place || !fields || !fieldKey) return true;

        const knownNumber = selectDealInvoiceNumber(getState());
        const entity = (await readPeriodEntity(place, fields)) ?? (await readPeriodEntity(place, fields));
        if (!entity) return false;
        const number = resolveInvoiceDefaults({ deal: entity, dealFields: fields }).invoiceNumber.trim();
        const isKept = isSamePeriodPlace(getState(), place) && selectDealInvoiceNumber(getState()) === knownNumber;
        if (!isKept || number === knownNumber.trim()) return true;

        dispatch(patchPeriodValues(place.kind, { [fieldKey]: number }));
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
        const period = selectOpenPeriod(getState());
        // открыли другой период: у него свой поставщик и свой номер, эта смена к нему не относится
        const isSameDeal = (): boolean =>
            getState().app.domain === domain &&
            getState().app.dealId === dealId &&
            selectOpenPeriod(getState()) === period;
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
