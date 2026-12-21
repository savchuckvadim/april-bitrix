import { getKonstructorInvoices } from '@workspace/nest-konstructor-api';
import type {
    DealInvoice,
    DealInvoiceActionRequest,
    DealInvoiceCancelResult,
    DealInvoiceListRequest,
    InvoiceGenerateRequest,
    InvoiceGenerateResponse,
    DealInvoicePayLinkRequest,
    DealInvoicePayLinkResult,
} from '../../model';

/**
 * Журнал счетов сделки: ЕДИНСТВЕННОЕ место, где слайс касается api-пакета.
 * Ручки идут под сессией портала, токен прикладывает общий транспорт пакета.
 */
export class DealInvoiceHelper {
    private api = getKonstructorInvoices();

    /** Все версии счетов сделки, свежие первыми; `variantSmartId` сужает до одного варианта. */
    async list(request: DealInvoiceListRequest): Promise<DealInvoice[]> {
        const response = await this.api.konstructorInvoiceApiList({
            domain: request.domain,
            dealId: request.dealId,
            ...(request.variantSmartId ? { variantSmartId: request.variantSmartId } : {}),
        });
        return response.items;
    }

    /**
     * Выдать счёт без КП. Повтор с тем же `operationId` не выдаёт второй счёт:
     * пока первый запрос в работе, сервер отвечает 409, потом возвращает прежний ответ.
     */
    generate(request: InvoiceGenerateRequest): Promise<InvoiceGenerateResponse> {
        return this.api.konstructorInvoiceApiGenerate(request);
    }

    /** Аннулировать счёт: он остаётся в списке со статусом «Аннулирован». Ответ несёт предупреждения (живая ссылка на оплату). */
    cancel(id: string, request: DealInvoiceActionRequest): Promise<DealInvoiceCancelResult> {
        return this.api.konstructorInvoiceApiCancel(id, this.body(request));
    }

    /** Вернуть аннулированный счёт в работу. */
    restore(id: string, request: DealInvoiceActionRequest): Promise<DealInvoice> {
        return this.api.konstructorInvoiceApiRestore(id, this.body(request));
    }

    /** Удалить аннулированный счёт без следа. */
    async remove(id: string, request: DealInvoiceActionRequest): Promise<void> {
        await this.api.konstructorInvoiceApiRemove(id, this.body(request));
    }

    /**
     * Ссылка на оплату счёта физлица. Повтор по счёту с выданной ссылкой отдаёт сохранённую.
     * Отказ приходит ошибкой запроса с кодом `PAY_LINK_*` в теле.
     */
    createPayLink(id: string, request: DealInvoicePayLinkRequest): Promise<DealInvoicePayLinkResult> {
        return this.api.invoicePayLinkCreate(id, {
            domain: request.domain,
            dealId: request.dealId,
            email: request.email,
        });
    }

    private body(request: DealInvoiceActionRequest): DealInvoiceActionRequest {
        return {
            domain: request.domain,
            dealId: request.dealId,
            requesterUserId: request.requesterUserId,
        };
    }
}
