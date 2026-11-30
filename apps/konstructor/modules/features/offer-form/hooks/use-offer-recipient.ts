'use client';

import { useAppDispatch, useAppSelector } from '@/modules/app/lib/hooks/redux';
import { selectCurrentRequisiteInn } from '@/modules/entities/client-inn';
import {
    declineRecipientCase,
    offerDocumentActions,
    selectOfferCaseLoading,
    selectOfferRecipient,
    type OfferRecipientCaseField,
    type OfferRecipientField,
} from '@/modules/entities/offer-document';

/**
 * Получатель КП: поля шапки, падеж по blur ФИО/должности. ИНН при сохранённом
 * реквизите с ИНН берётся из него и здесь не правится: источник один, реквизиты.
 */
export const useOfferRecipient = () => {
    const dispatch = useAppDispatch();
    const recipient = useAppSelector(selectOfferRecipient);
    const caseLoading = useAppSelector(selectOfferCaseLoading);
    const isInnFromRequisite = useAppSelector(state => Boolean(selectCurrentRequisiteInn(state)));

    return {
        recipient,
        isInnFromRequisite,
        isCaseLoading: (field: OfferRecipientCaseField) => caseLoading.includes(field),
        setField: (field: OfferRecipientField, value: string) =>
            dispatch(offerDocumentActions.setRecipientField({ field, value })),
        blurCase: (field: OfferRecipientCaseField) => void dispatch(declineRecipientCase(field)),
    };
};
