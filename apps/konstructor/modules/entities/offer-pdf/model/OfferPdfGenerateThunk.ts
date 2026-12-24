import type { AppThunk } from '@/modules/app/model/store';
import {
    applyRenumberedInvoice,
    ensureDocumentManager,
    selectOfferSalesFlowFields,
    takeInvoiceNumber,
} from '../../offer-document';
import { saveSnapshot } from '../../snapshot';
import { offerPdfApi, readOfferPdfError } from '../lib/api/offer-pdf.api';
import { withOfferPdfInvoice, withOfferPdfManager, withOfferPdfSalesFlow } from '../lib/build-offer-pdf-request';
import { renumberedInvoiceNumber } from '../lib/renumbered-invoice.util';
import type { OfferPdfGenerateRequest, OfferPdfGenerateResponse } from './types';

/** Итог «Сформировать PDF»: ответ бэка или текст ошибки для экрана. */
export type OfferPdfGenerateOutcome =
    | { status: 'done'; result: OfferPdfGenerateResponse }
    | { status: 'error'; error: string };

/**
 * «Сформировать PDF» по запросу превью: подписант (ответственный сделки; пока
 * он читается, PDF ждёт, не прочитался — менеджер подтверждает подпись своим
 * именем) подставляется менеджером в запрос → слепок сделки (чтобы стиль и
 * сборка пережили уход со страницы, как у Word-потока) → номер счёта у
 * нумератора, если счёт просят и номер пуст (поставщика сменили после сборки
 * запроса — ошибка, PDF не формируется) → файл вместе со счётом и полями
 * потока продаж (`salesFlow` по отделу, `presentation` с выбранной
 * презентацией). Успех — по ответу бэка.
 */
export const generateOfferPdf =
    (request: OfferPdfGenerateRequest): AppThunk<Promise<OfferPdfGenerateOutcome>> =>
    async (dispatch, getState) => {
        try {
            const manager = await dispatch(ensureDocumentManager());
            // слепок не сохранился — не повод не отдать документ: ошибку покажет статус слепка
            await dispatch(saveSnapshot());
            // номер берём перед самым запросом: сорвавшийся слепок не должен жечь номер нумератора
            // поставщик, на которого уходит счёт: менеджер может сменить его, пока запрос в пути
            const providerId = getState().documentProvider.current?.id ?? null;
            const taken = await dispatch(takeInvoiceNumber({ providerId: request.providerId, title: 'PDF' }));
            if (taken.error) return { status: 'error', error: taken.error };
            const body = withOfferPdfSalesFlow(
                withOfferPdfInvoice(withOfferPdfManager(request, manager), taken.invoice),
                selectOfferSalesFlowFields(getState()),
            );
            const result = await offerPdfApi.generate(body);
            // номер был занят счётом с другим составом: сервер выдал новый
            const renumbered = renumberedInvoiceNumber(result, taken.invoice.invoiceNumber);
            if (renumbered) dispatch(applyRenumberedInvoice(renumbered, providerId));
            return { status: 'done', result };
        } catch (error) {
            return { status: 'error', error: await readOfferPdfError(error) };
        }
    };
