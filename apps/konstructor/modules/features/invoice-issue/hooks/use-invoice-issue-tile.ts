'use client';

import { useAppSelector } from '@/modules/app';
import { ROUTE_KONSTRUCTOR } from '@/modules/shared/lib/routing';
import { selectIsInvoiceClosedByErrors } from '../model/composition-errors.selector';
import { useInvoiceIssueButton } from './use-invoice-issue-button';

/** Плитка «Счёт» на экране документов: вход в форму, закрытый вместе с документами при ошибках состава. */
export const useInvoiceIssueTile = () => {
    const button = useInvoiceIssueButton(ROUTE_KONSTRUCTOR.DOCUMENT);
    const isClosed = useAppSelector(selectIsInvoiceClosedByErrors);

    return { ...button, isClosed };
};
