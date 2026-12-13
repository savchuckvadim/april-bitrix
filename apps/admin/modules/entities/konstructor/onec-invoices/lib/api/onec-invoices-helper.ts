// Тег «Admin Konstructor Invoices» сгенерирован, но в ручной баррель
// `@workspace/nest-admin-api/src/generated/index.ts` не внесён, поэтому клиент
// берётся прямым путём к сгенерированному файлу. Появится строка в барреле —
// импорт сменится на корневой `@workspace/nest-admin-api`.
import { getAdminKonstructorInvoices } from '@workspace/nest-admin-api/src/generated/admin-konstructor-invoices/admin-konstructor-invoices';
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
