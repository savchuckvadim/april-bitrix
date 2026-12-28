'use client';

import { useState } from 'react';
import { useAppSelector } from '@/modules/app';
import type { InvoiceFileFormat } from '@/modules/entities/deal-invoice';
import { initialPayDate } from '../lib/invoice-date.util';
import type { DirtyVariantChoice, InvoiceIssuePlan } from '../lib/invoice-issue-plan.util';
import {
    pinTypedNumber,
    RENUMBER_HINT,
    shownInvoiceNumber,
    type TypedInvoiceNumber,
} from '../lib/typed-invoice-number.util';
import { selectDealPayDate, selectInitialInvoiceNumber } from '../model/invoice-issue.selectors';

export interface UseIssueOptionsParams {
    /** План главной кнопки */
    plan: InvoiceIssuePlan;
    /** Состав отмеченных наборов разошёлся с прежним счётом варианта */
    isCompositionChanged: boolean;
    /** У формы две кнопки выбора: закреплённый номер годится только своей */
    hasVariantChoice: boolean;
}

/**
 * Параметры файла и номер счёта: формат PDF по умолчанию, с печатями, номер из
 * сделки или пустой. Новый вариант начинается с пустого номера: тот же номер и
 * состав перетащил бы прежний счёт в новый вариант. «Изменить текущий вариант» с
 * другим составом отмеченных наборов — тоже с пустым: нумератор даст новый. Поле
 * показывает номер главной кнопки. Смена поставщика снимает введённый номер: он
 * взят у нумератора прежнего.
 */
export const useIssueOptions = ({ plan, isCompositionChanged, hasVariantChoice }: UseIssueOptionsParams) => {
    const [format, setFormat] = useState<InvoiceFileFormat>('pdf');
    const [withStamps, setWithStamps] = useState(true);
    const dealPayDate = useAppSelector(selectDealPayDate);
    // null: поле не трогали, показываем срок по умолчанию
    const [typedDate, setInvoiceDate] = useState<string | null>(null);
    const initialNumber = useAppSelector(selectInitialInvoiceNumber);
    const providerId = useAppSelector(state => state.documentProvider.current?.id ?? null);
    // менеджер ничего не вводил: показываем номер сделки, а ввод держим отдельно
    const [typed, setTyped] = useState<TypedInvoiceNumber | null>(null);

    /** Номер для нажатой кнопки; `pressed` — какая из двух кнопок выбора, null — кнопка одна */
    const numberFor = (submitPlan: InvoiceIssuePlan, pressed: DirtyVariantChoice | null): string =>
        shownInvoiceNumber({ typed, providerId, plan: submitPlan, initialNumber, isCompositionChanged, pressed });
    const mainPressed: DirtyVariantChoice | null = hasVariantChoice ? 'update-current' : null;
    const shownNumber = numberFor(plan, mainPressed);
    const isRenumbered = plan === 'update-current' && isCompositionChanged && shownNumber === '';

    return {
        format,
        setFormat,
        withStamps,
        setWithStamps,
        invoiceDate: typedDate ?? initialPayDate(dealPayDate, new Date()),
        setInvoiceDate,
        invoiceNumber: shownNumber,
        /** Почему поле пустое: состав изменился, номер даст нумератор */
        numberHint: isRenumbered ? RENUMBER_HINT : null,
        numberFor,
        setInvoiceNumber: (value: string) => setTyped({ value, providerId }),
        /**
         * Номер, который уходит с нажатой кнопкой, закрепляется за ней: после
         * записи сборки поле не меняет значение вслед за планом, а вторая кнопка
         * его не берёт.
         */
        pinInvoiceNumber: (submitPlan: InvoiceIssuePlan, pressed: DirtyVariantChoice | null) =>
            setTyped(current => pinTypedNumber(current, numberFor(submitPlan, pressed), providerId, pressed)),
    };
};
