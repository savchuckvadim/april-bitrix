'use client';

import { useState } from 'react';
import {
    isPayLinkEmailValid,
    payLinkAmountDue,
    payLinkDrift,
    payLinkDriftText,
    payLinkRowView,
    type DealInvoice,
} from '@/modules/entities/deal-invoice';
import { formatRub } from '@/modules/shared/lib/money';

/**
 * Содержимое окна ссылки на оплату: e-mail для чека (состояние только окна),
 * сумма к оплате, вид кнопки и сверка готовой ссылки с нынешним счётом.
 */
export const usePayLinkDialog = (invoice: DealInvoice, initialEmail: string) => {
    const [email, setEmail] = useState(initialEmail);
    const { payLink } = invoice;
    return {
        email,
        setEmail,
        emailValid: isPayLinkEmailValid(email),
        amountText: formatRub(payLinkAmountDue(invoice)),
        staleNote: payLinkRowView(invoice).note,
        driftText: payLink ? payLinkDriftText(payLinkDrift(invoice, payLink)) : null,
    };
};
