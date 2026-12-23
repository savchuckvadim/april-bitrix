'use client';

import { useState } from 'react';
import { useAppSelector } from '@/modules/app';
import type { InvoiceFileFormat } from '@/modules/entities/deal-invoice';
import type { InvoiceIssuePlan } from '../lib/invoice-issue-plan.util';
import { pinTypedNumber, shownInvoiceNumber, type TypedInvoiceNumber } from '../lib/typed-invoice-number.util';
import { selectInitialInvoiceNumber } from '../model/invoice-issue.selectors';

/**
 * Параметры файла и номер счёта: формат PDF по умолчанию, с печатями, номер из
 * сделки или пустой. Новый вариант начинается с пустого номера: тот же номер и
 * состав перетащил бы прежний счёт в новый вариант. Смена поставщика снимает
 * введённый номер: он взят у нумератора прежнего.
 */
export const useIssueOptions = (plan: InvoiceIssuePlan) => {
    const [format, setFormat] = useState<InvoiceFileFormat>('pdf');
    const [withStamps, setWithStamps] = useState(true);
    const initialNumber = useAppSelector(selectInitialInvoiceNumber);
    const providerId = useAppSelector(state => state.documentProvider.current?.id ?? null);
    // менеджер ничего не вводил: показываем номер сделки, а ввод держим отдельно
    const [typed, setTyped] = useState<TypedInvoiceNumber | null>(null);

    const shownNumber = shownInvoiceNumber({ typed, providerId, plan, initialNumber });

    return {
        format,
        setFormat,
        withStamps,
        setWithStamps,
        invoiceNumber: shownNumber,
        setInvoiceNumber: (value: string) => setTyped({ value, providerId }),
        /** Показанный номер фиксируется: после записи варианта поле не меняет значение вслед за планом */
        pinInvoiceNumber: () => setTyped(current => pinTypedNumber(current, shownNumber, providerId)),
    };
};
