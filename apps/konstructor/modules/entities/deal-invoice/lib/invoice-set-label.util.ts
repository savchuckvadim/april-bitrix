import type { DealInvoice } from '../model';

/**
 * Набор счёта: «Основной» или «Для сравнения N». `setIndex` набора для
 * сравнения считается с нуля, номер для менеджера на единицу больше (как
 * «Набор N» в таблице цен КП).
 */
export const invoiceSetLabel = (
    invoice: Pick<DealInvoice, 'setKind' | 'setIndex'>,
): string => {
    if (invoice.setKind !== 'alternative') return 'Основной';
    return invoice.setIndex === null ? 'Для сравнения' : `Для сравнения ${invoice.setIndex + 1}`;
};
