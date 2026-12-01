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
import { recipientInnNote } from '../lib/recipient-inn-note.util';

/**
 * Получатель КП: поля «Кому» в карточке письма, падеж по blur ФИО/должности.
 * ИНН берётся из текущего реквизита; менеджер может заменить его своим и
 * вернуть ИНН реквизита одной кнопкой.
 */
export const useOfferRecipient = () => {
    const dispatch = useAppDispatch();
    const recipient = useAppSelector(selectOfferRecipient);
    const caseLoading = useAppSelector(selectOfferCaseLoading);
    const requisiteInn = useAppSelector(selectCurrentRequisiteInn);

    return {
        recipient,
        innNote: recipientInnNote(recipient.inn, requisiteInn),
        isCaseLoading: (field: OfferRecipientCaseField) => caseLoading.includes(field),
        setField: (field: OfferRecipientField, value: string) =>
            dispatch(offerDocumentActions.setRecipientField({ field, value })),
        restoreInn: () => {
            if (requisiteInn) dispatch(offerDocumentActions.syncRecipientInn(requisiteInn));
        },
        blurCase: (field: OfferRecipientCaseField) => void dispatch(declineRecipientCase(field)),
    };
};
