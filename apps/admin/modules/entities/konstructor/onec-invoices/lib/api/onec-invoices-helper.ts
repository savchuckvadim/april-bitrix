import { getAdminKonstructorInvoices } from '@workspace/nest-admin-api';
import type { OnecInvoiceDealPage, OnecInvoicesQuery } from '../../model';
import { toOnecInvoiceDealPage } from '../onec-invoice-normalize.util';

/**
 * Единственное место импорта транспорта журнала выданных счетов
 * (`admin/konstructor/invoices`). Только чтение; ответ сразу приводится к
 * доменным типам.
 */
export class OnecInvoicesHelper {
    private api: ReturnType<typeof getAdminKonstructorInvoices>;

    constructor() {
        this.api = getAdminKonstructorInvoices();
    }

    /** Страница сделок с их счетами (под фильтром) и итогами. */
    async listByDeal(query: OnecInvoicesQuery): Promise<OnecInvoiceDealPage> {
        return toOnecInvoiceDealPage(await this.api.adminInvoicesListByDeal(query));
    }
}
