import { describe, expect, it, vi } from 'vitest';
import type { RootState } from '@/modules/app/model/store';
import type { SupplyFormItem } from '../dto';
import { selectItemToValue } from '../../lib/supply-form.util';
import { supplyReportActions } from '../SupplyReportSlice';
import { setSupplyValue } from '../SupplyFieldThunk';

/** Подстановка номера договора и счёта при ответе «Да»: чтение сделки, портала и экрана «Договор». */

vi.mock('../../lib/api/supply-report-helper', () => ({ SupplyReportHelper: class {} }));

const YES = { id: 0, code: 'yes', name: 'Да', title: 'Да' };
const NO = { id: 1, code: 'no', name: 'Нет', title: 'Нет' };

const field = (code: string, over: Partial<SupplyFormItem> = {}): SupplyFormItem =>
    ({
        type: 'string',
        name: code,
        value: '',
        isRequired: false,
        code,
        group: 'supply',
        isActive: false,
        isDisable: false,
        order: 0,
        includes: [],
        supplies: [],
        contractType: [],
        ...over,
    }) as SupplyFormItem;

const formItems = (contract: 'yes' | 'no', invoice: 'yes' | 'no'): SupplyFormItem[] => [
    field('is_contract_done', {
        type: 'select',
        isActive: true,
        component: 'contract',
        items: [YES, NO],
        value: selectItemToValue(contract === 'yes' ? YES : NO),
    }),
    field('contract_number', { component: 'contract' }),
    field('is_invoice_done', {
        type: 'select',
        isActive: true,
        component: 'invoice',
        items: [YES, NO],
        value: selectItemToValue(invoice === 'yes' ? YES : NO),
    }),
    field('invoice_number', { component: 'invoice' }),
];

interface StateInput {
    items: SupplyFormItem[];
    enteredContractNumber?: string;
    /** Поля сделки: pbx-код → значение в сделке */
    dealValues?: Record<string, string>;
    /** Чей номер счёта в сделке; без него неизвестно */
    invoiceOwnerId?: string;
}

/** Состояние ровно с теми срезами, которые читает thunk. */
const stateOf = ({ items, enteredContractNumber = '', dealValues = {}, invoiceOwnerId }: StateInput): RootState => {
    const codes = Object.keys(dealValues);
    return {
        supplyReport: { items },
        documentProvider: { current: { id: '1' } },
        snapshot: {
            rememberedInvoiceOwners: [],
            provider: null,
            invoiceNumberOwner: invoiceOwnerId
                ? { number: dealValues.invoice_number, providerId: invoiceOwnerId }
                : null,
        },
        contractDocument: { contractNumber: enteredContractNumber },
        portal: {
            current: { bitrixDeal: { bitrixfields: codes.map(code => ({ code, bitrixId: code.toUpperCase() })) } },
        },
        app: {
            bitrix: {
                deal: Object.fromEntries(codes.map(code => [`UF_CRM_${code.toUpperCase()}`, dealValues[code]])),
            },
        },
    } as unknown as RootState;
};

/** Применяет thunk к состоянию и возвращает записанные значения по коду поля. */
const writtenBy = (state: RootState, code: string, value: SupplyFormItem['value']) => {
    const dispatch = vi.fn();
    setSupplyValue(code, value)(dispatch, () => state, undefined);
    const written: Record<string, unknown> = {};
    for (const [call] of dispatch.mock.calls) {
        if (call.type === supplyReportActions.setValue.type) written[call.payload.code] = call.payload.value;
    }
    return written;
};

describe('setSupplyValue: номер договора и счёта по умолчанию', () => {
    it('«Да» у договора: номер из поля сделки contract_number попадает в форму отчёта', () => {
        const state = stateOf({ items: formItems('yes', 'no'), dealValues: { contract_number: '245/Д' } });
        expect(writtenBy(state, 'is_contract_done', selectItemToValue(YES))).toEqual({
            is_contract_done: selectItemToValue(YES),
            contract_number: '245/Д',
        });
    });

    it('в сделке номера нет: берётся номер с экрана «Договор»', () => {
        const state = stateOf({ items: formItems('yes', 'no'), enteredContractNumber: '17' });
        expect(writtenBy(state, 'is_contract_done', selectItemToValue(YES))).toMatchObject({ contract_number: '17' });
    });

    it('«Да» у счёта: номер из поля сделки invoice_number', () => {
        const state = stateOf({ items: formItems('no', 'yes'), dealValues: { invoice_number: 'С-88' } });
        expect(writtenBy(state, 'is_invoice_done', selectItemToValue(YES))).toMatchObject({ invoice_number: 'С-88' });
    });

    it('номер сделки выдан другому поставщику: в отчёт не попадает', () => {
        const dealValues = { invoice_number: 'С-88' };
        const foreign = stateOf({ items: formItems('no', 'yes'), dealValues, invoiceOwnerId: '2' });
        expect(writtenBy(foreign, 'is_invoice_done', selectItemToValue(YES))).toEqual({
            is_invoice_done: selectItemToValue(YES),
        });
        const own = stateOf({ items: formItems('no', 'yes'), dealValues, invoiceOwnerId: '1' });
        expect(writtenBy(own, 'is_invoice_done', selectItemToValue(YES))).toMatchObject({ invoice_number: 'С-88' });
    });

    it('«Нет»: пишется только сам ответ', () => {
        const state = stateOf({ items: formItems('no', 'no'), dealValues: { contract_number: '245/Д' } });
        expect(writtenBy(state, 'is_contract_done', selectItemToValue(NO))).toEqual({
            is_contract_done: selectItemToValue(NO),
        });
    });

    it('ни в сделке, ни на экране договора номера нет: пишется только ответ', () => {
        const state = stateOf({ items: formItems('yes', 'no') });
        expect(writtenBy(state, 'is_contract_done', selectItemToValue(YES))).toEqual({
            is_contract_done: selectItemToValue(YES),
        });
    });
});
