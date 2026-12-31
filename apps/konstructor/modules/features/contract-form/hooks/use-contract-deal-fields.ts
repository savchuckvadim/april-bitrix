'use client';

import { useAppDispatch, useAppSelector } from '@/modules/app/lib/hooks/redux';
import {
    CONTRACT_DEAL_FIELDS,
    buildDealFieldRows,
    contractDocumentActions,
    saveContractDealField,
    selectContractDealFields,
    type ContractDealField,
    type DealFieldRowLayout,
} from '@/modules/entities/contract-document';
import { selectPeriodStore } from '@/modules/entities/service-offer';
import { dealFieldsSaveNote } from '../lib/deal-fields-save-note.util';

/**
 * Поля сделки Bitrix для документа: правка в состоянии, запись в Bitrix по blur.
 * `rows` — поля по строкам раскладки; без раскладки все поля идут одной строкой
 * и текут по сетке карточки.
 */
export const useContractDealFields = (
    definitions: ContractDealField[] = CONTRACT_DEAL_FIELDS,
    layout?: DealFieldRowLayout,
) => {
    const dispatch = useAppDispatch();
    const values = useAppSelector(selectContractDealFields);
    const savingField = useAppSelector(state => state.contractDocument.savingField);
    const saveError = useAppSelector(state => state.contractDocument.saveError);
    const hasDeal = useAppSelector(state => Boolean(state.app.dealId));
    const store = useAppSelector(selectPeriodStore);

    const fields = definitions.map(field => ({ ...field, value: values[field.code] ?? '' }));

    return {
        fields,
        rows: layout ? buildDealFieldRows(layout, fields) : [fields],
        savingField,
        saveError,
        // без сделки запись в Bitrix невозможна — поля только для документа
        hasDeal,
        saveNote: dealFieldsSaveNote(store),
        setValue: (code: string, value: string) => dispatch(contractDocumentActions.setDealField({ code, value })),
        save: (code: string) => void dispatch(saveContractDealField(code)),
    };
};
