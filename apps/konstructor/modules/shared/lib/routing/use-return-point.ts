'use client';

import { useSearchParams } from 'next/navigation';
import { parseInvoiceReturn, parseReturnPoint, RETURN_PARAM, type InvoiceReturn, type ReturnPoint } from './return-point.util';

/*
 * Источник из адреса. Только на экранах, которые грузятся через `next/dynamic`
 * без SSR (вкладка «Счета», форма счёта): useSearchParams вне Suspense ломает
 * статическую сборку страниц.
 */

/** `?from=` вкладки «Счета». */
export const useReturnPoint = (): ReturnPoint | null => parseReturnPoint(useSearchParams().get(RETURN_PARAM));

/** `?from=…&back=…` формы счёта. */
export const useInvoiceReturn = (): InvoiceReturn => parseInvoiceReturn(useSearchParams());
