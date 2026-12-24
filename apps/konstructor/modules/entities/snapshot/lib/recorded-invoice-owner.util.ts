// прямым путём: баррель экрана КП тянет UI, здесь нужно чистое правило
import { dealInvoiceNumberOwner } from '../../offer-document/lib/invoice-number-owner.util';
import type { SnapshotV2 } from '../model/types';
import { readInvoiceNumberOwner } from './v2/snapshot-provider.util';

/** Чей номер счёта по записи слепка: её пара, иначе поставщик записи; запись не знает — null. */
export const recordedInvoiceNumberOwner = (
    number: string,
    recorded: Pick<SnapshotV2, 'invoiceNumberOwner' | 'providerId'>,
): string | null => dealInvoiceNumberOwner(number, [readInvoiceNumberOwner(recorded)], recorded.providerId ?? null);
