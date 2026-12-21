'use client';

import { useState } from 'react';
import { useAppSelector } from '@/modules/app';
import type { InvoiceFileFormat } from '@/modules/entities/deal-invoice';
import type { InvoiceIssuePlan } from '../lib/invoice-issue-plan.util';
import { selectInitialInvoiceNumber } from '../model/invoice-issue.selectors';

/**
 * Параметры файла и номер счёта: формат PDF по умолчанию, с печатями, номер из
 * сделки или пустой. Новый вариант начинается с пустого номера: тот же номер и
 * состав перетащил бы прежний счёт в новый вариант.
 */
export const useIssueOptions = (plan: InvoiceIssuePlan) => {
    const [format, setFormat] = useState<InvoiceFileFormat>('pdf');
    const [withStamps, setWithStamps] = useState(true);
    const initialNumber = useAppSelector(selectInitialInvoiceNumber);
    // менеджер ничего не вводил: показываем номер сделки, а ввод держим отдельно
    const [typedNumber, setTypedNumber] = useState<string | null>(null);

    const shownNumber = typedNumber ?? (plan === 'new-variant' ? '' : initialNumber);

    return {
        format,
        setFormat,
        withStamps,
        setWithStamps,
        invoiceNumber: shownNumber,
        setInvoiceNumber: (value: string) => setTypedNumber(value),
        /** Показанный номер фиксируется: после записи варианта поле не меняет значение вслед за планом */
        pinInvoiceNumber: () => setTypedNumber(current => current ?? shownNumber),
    };
};
