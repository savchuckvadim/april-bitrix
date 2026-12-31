import type { PBXField } from '@workspace/pbx';
import type { RootState } from '@/modules/app/model/store';
// прямыми путями: баррели КП и сервисного периода тянут их thunk'и
import { selectDealInvoiceNumberForProvider } from '../../offer-document/lib/select-invoice';
import {
    selectPeriodFieldValue,
    selectPeriodFields,
    selectPeriodValues,
} from '../../service-offer/model/period-fields.selectors';
import type { SupplyStoredSource } from './supply-stored-values.util';
import type { SupplyNumberSources } from './supply-number-defaults.util';

/** Значение поля сделки как строка: строка или число, всё остальное — пусто. */
const dealText = (value: unknown): string =>
    typeof value === 'string' ? value.trim() : typeof value === 'number' ? String(value) : '';

/**
 * Поля портала, в которых живёт блок «Поставка»: поля сделки, а в следующем
 * периоде отдела сервиса — поля его смарта. Портал не загружен — null.
 */
export const supplyDealFieldsOf = (state: RootState): PBXField[] | null => selectPeriodFields(state);

/** Сохранённое для формы «Поставка»: поля портала, значения открытого периода, черновик слепка. */
export const supplyStoredSourceOf = (state: RootState): SupplyStoredSource => ({
    fields: supplyDealFieldsOf(state),
    deal: selectPeriodValues(state),
    draft: state.supplyReport.draft,
});

/**
 * Номера, которые уже известны: поля сделки `contract_number` и `invoice_number`
 * (портал заводит их сам, нет поля — пусто) и номер договора с экрана «Договор».
 * Счёт печатается в отчёте рядом с реквизитами поставщика, поэтому номер,
 * выданный другому поставщику, не подставляется.
 */
export const supplyNumberSourcesOf = (state: RootState): SupplyNumberSources => ({
    dealContractNumber: dealText(selectPeriodFieldValue(state, 'contract_number')),
    enteredContractNumber: state.contractDocument.contractNumber,
    dealInvoiceNumber: selectDealInvoiceNumberForProvider(state),
});
