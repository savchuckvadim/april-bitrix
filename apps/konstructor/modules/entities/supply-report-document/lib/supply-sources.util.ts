import { readFieldValue, type PBXField } from '@workspace/pbx';
import type { RootState } from '@/modules/app/model/store';
// прямым путём: баррель КП тянет его thunk'и
import { selectDealInvoiceNumberForProvider } from '../../offer-document/lib/select-invoice';
import type { SupplyStoredSource } from './supply-stored-values.util';
import type { SupplyNumberSources } from './supply-number-defaults.util';

/** Значение поля сделки как строка: строка или число, всё остальное — пусто. */
const dealText = (value: unknown): string =>
    typeof value === 'string' ? value.trim() : typeof value === 'number' ? String(value) : '';

/** Поля сделки портала по pbx-кодам; портал не загружен — null. */
export const supplyDealFieldsOf = (state: RootState): PBXField[] | null =>
    state.portal.current?.bitrixDeal?.bitrixfields ?? null;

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
