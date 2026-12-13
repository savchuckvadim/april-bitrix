import { getAdminKonstructorInvoices } from '@workspace/nest-admin-api';
import type { OnecInvoiceDealPage, OnecInvoicesQuery } from '../../model';

/**
 * Единственное место импорта транспорта журнала выданных счетов
 * (`admin/konstructor/invoices`). Только чтение.
 */
export class OnecInvoicesHelper {
    private api: ReturnType<typeof getAdminKonstructorInvoices>;

    constructor() {
        this.api = getAdminKonstructorInvoices();
    }

    /** Страница сделок с их счетами (под фильтром) и итогами. */
    listByDeal(query: OnecInvoicesQuery): Promise<OnecInvoiceDealPage> {
        return this.api.adminInvoicesListByDeal(query);
    }
}
