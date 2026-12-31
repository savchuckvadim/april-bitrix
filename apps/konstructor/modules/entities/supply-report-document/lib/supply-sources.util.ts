import { createSelector } from '@reduxjs/toolkit';
import { readFieldValue, type PBXField } from '@workspace/pbx';
import type { RootState } from '@/modules/app/model/store';
// прямым путём: баррель КП тянет его thunk'и
import { selectDealInvoiceNumberForProvider } from '../../offer-document/lib/select-invoice';
import { selectIsServiceSmartMode } from '../../service-offer/model/ServiceOfferSlice';
import type { SupplyStoredSource } from './supply-stored-values.util';
import type { SupplyNumberSources } from './supply-number-defaults.util';

/** Значение поля сделки как строка: строка или число, всё остальное — пусто. */
const dealText = (value: unknown): string =>
    typeof value === 'string' ? value.trim() : typeof value === 'number' ? String(value) : '';

/**
 * Поля сделки портала, в которых живёт блок «Поставка»; портал не загружен —
 * null. В «следующем периоде» сервисного отдела файловых полей среди них нет:
 * договор и счёт будущего периода не заменяют файлы действующего.
 */
export const supplyDealFieldsOf: (state: RootState) => PBXField[] | null = createSelector(
    (state: RootState) => state.portal.current?.bitrixDeal?.bitrixfields ?? null,
    selectIsServiceSmartMode,
    (fields, isNextPeriod) => (isNextPeriod && fields ? fields.filter(field => field.type !== 'file') : fields),
);

/** Сохранённое для формы «Поставка»: поля портала, сделка из стора, черновик слепка. */
export const supplyStoredSourceOf = (state: RootState): SupplyStoredSource => ({
    fields: supplyDealFieldsOf(state),
    deal: state.app.bitrix.deal,
    draft: state.supplyReport.draft,
});

/**
 * Номера, которые уже известны: поля сделки `contract_number` и `invoice_number`
 * (портал заводит их сам, нет поля — пусто) и номер договора с экрана «Договор».
 * Счёт печатается в отчёте рядом с реквизитами поставщика, поэтому номер,
 * выданный другому поставщику, не подставляется.
 */
export const supplyNumberSourcesOf = (state: RootState): SupplyNumberSources => {
    const portalFields = supplyDealFieldsOf(state);
    const deal = state.app.bitrix.deal;
    return {
        dealContractNumber: dealText(readFieldValue(portalFields, deal, 'contract_number')),
        enteredContractNumber: state.contractDocument.contractNumber,
        dealInvoiceNumber: selectDealInvoiceNumberForProvider(state),
    };
};
