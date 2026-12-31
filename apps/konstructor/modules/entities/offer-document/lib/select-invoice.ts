import { createSelector } from '@reduxjs/toolkit';
import type { RootState } from '@/modules/app/model/store';
import type { InvoiceNumberOwner } from '../../snapshot/model/types';
// прямым путём: баррель сервисного периода тянет слепок и поставщика
import { selectPeriodFields, selectPeriodValues } from '../../service-offer/model/period-fields.selectors';
import { resolveInvoiceDefaults } from './document-defaults.util';
import { dealInvoiceNumberOwner, invoiceForProvider, numberForProvider } from './invoice-number-owner.util';
import { buildRequestInvoice, hasComparisonSets, isInvoiceRequested } from './invoice-request.util';

/** В КП есть наборы для сравнения (непустые): от этого зависит вопрос о счетах на все товары. */
export const selectHasComparisonSets = (state: RootState): boolean => hasComparisonSets(state.rowSet.alternative);

const selectCurrentProviderId = (state: RootState): string | null => state.documentProvider.current?.id ?? null;

/**
 * Счёт экрана КП для текущего поставщика: номер, взятый у нумератора другого
 * поставщика, не показывается и в запрос не уходит. Вернули того поставщика —
 * номер снова на месте.
 */
export const selectOfferInvoice = createSelector(
    [
        (state: RootState) => state.offerDocument.invoice,
        (state: RootState) => state.offerDocument.invoiceNumberProviderId,
        selectCurrentProviderId,
    ],
    invoiceForProvider,
);

/** Счёт так, как он уходит в запрос КП (Word и PDF). */
export const selectOfferRequestInvoice = createSelector(
    [selectOfferInvoice, selectHasComparisonSets],
    (invoice, withComparisonSets) => buildRequestInvoice(invoice, withComparisonSets),
);

/** Просят ли хоть один счёт: от этого зависит, показывать ли дату и номер. */
export const selectInvoiceRequested = (state: RootState): boolean =>
    isInvoiceRequested(selectOfferRequestInvoice(state));

/**
 * Номер и срок оплаты счёта из полей сделки, а в следующем периоде отдела
 * сервиса — из его элемента смарта: счёт продления не меняет счёт действующего.
 */
export const selectDealInvoiceDefaults = (state: RootState): ReturnType<typeof resolveInvoiceDefaults> =>
    resolveInvoiceDefaults({ deal: selectPeriodValues(state), dealFields: selectPeriodFields(state) });

/** Номер счёта из поля сделки (`invoice_number`); нет поля или значения — пусто. */
export const selectDealInvoiceNumber = (state: RootState): string => selectDealInvoiceDefaults(state).invoiceNumber;

/** Срок оплаты из поля сделки (`first_pay_date`, `ГГГГ-ММ-ДД`); нет поля или значения — пусто. */
export const selectDealInvoiceDate = (state: RootState): string => selectDealInvoiceDefaults(state).invoiceDate;

/** Чей номер счёта в сделке (dealInvoiceNumberOwner); null — неизвестно. */
export const selectDealInvoiceNumberOwner = (state: RootState): string | null =>
    dealInvoiceNumberOwner(
        selectDealInvoiceNumber(state),
        [state.snapshot.invoiceNumberOwner, ...state.snapshot.rememberedInvoiceOwners],
        state.snapshot.provider?.id ?? null,
    );

/**
 * Пара «номер счёта — поставщик» для слепка. Владелец, известный только по
 * поставщику прежнего слепка, записывается явно: новый слепок уйдёт уже с
 * другим поставщиком, и без пары номер достался бы ему.
 */
export const selectDealInvoiceOwnerPair = (state: RootState): InvoiceNumberOwner | null => {
    const number = selectDealInvoiceNumber(state).trim();
    const providerId = selectDealInvoiceNumberOwner(state);
    return number && providerId ? { number, providerId } : state.snapshot.invoiceNumberOwner;
};

/** Номер счёта сделки, если он годится текущему поставщику; номер другого — пусто. */
export const selectDealInvoiceNumberForProvider = (state: RootState): string =>
    numberForProvider(selectDealInvoiceNumber(state), selectDealInvoiceNumberOwner(state), selectCurrentProviderId(state));
