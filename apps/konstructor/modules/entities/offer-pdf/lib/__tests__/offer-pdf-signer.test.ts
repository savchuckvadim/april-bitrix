import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { configureStore, createListenerMiddleware, type UnknownAction } from '@reduxjs/toolkit';
import type { IBXDeal } from '@bitrix/index';
import type { IBXUser } from '@bitrix/domain/interfaces/bitrix.interface';
import { appActions, appReducer } from '@/modules/app/model/AppSlice';
import { setupDealAssigneeListener } from '@/modules/app/model/listeners/deal-assignee.listener';
import type { RootState } from '@/modules/app/model/store';
import { resetEmployeeReads } from '../../../deal';
import { recordOf, variantItems } from '../../../offer-document/lib/__fixtures__/variant-records';
import { rootStateWithVariants } from '../../../offer-document/lib/__fixtures__/variants-state';
import { InvoiceCounterHelper } from '../../../offer-document/lib/api/invoice-counter-helper';
import { offerDocumentActions, offerDocumentReducer } from '../../../offer-document/model/OfferDocumentSlice';
import { documentProvidertAC } from '../../../provider';
import { documentProviderReducer } from '../../../provider/model/DocumentProviderSlice';
import { generateOfferPdf } from '../../model/OfferPdfGenerateThunk';
import {
    OFFER_PDF_DEFAULT_SETTINGS,
    type OfferPdfGenerateRequest,
    type OfferPdfGenerateResponse,
} from '../../model/types';
import { buildOfferPdfGenerateRequest, type OfferPdfRequestOptions } from '../build-offer-pdf-request';
import { offerPdfRequestKey } from '../offer-pdf-request-key';

/**
 * PDF-КП: менеджер в подвале и на титуле — ответственный сделки. Запрос
 * превью собирается раньше и может нести текущего пользователя; «Сформировать
 * PDF» (generateOfferPdf, его зовёт use-offer-pdf-generate) ждёт подписанта и
 * подставляет его менеджером в запрос. Не прочитался — окно подписи.
 */
const mocks = vi.hoisted(() => ({
    getByIds: vi.fn<(ids: number[], select: string[]) => Promise<IBXUser[]>>(),
    generate: vi.fn<(dto: OfferPdfGenerateRequest) => Promise<OfferPdfGenerateResponse>>(),
}));

vi.mock('@bitrix/bitrix', () => ({
    Bitrix: { getService: () => ({ user: { getByIds: mocks.getByIds } }) },
}));
vi.mock('../api/offer-pdf.api', async importOriginal => ({
    ...(await importOriginal<typeof import('../api/offer-pdf.api')>()),
    offerPdfApi: { generate: mocks.generate },
}));
vi.mock('@/modules/entities/snapshot', async importOriginal => ({
    ...(await importOriginal<typeof import('@/modules/entities/snapshot')>()),
    saveSnapshot: () => () => Promise.resolve(true),
}));

const options: OfferPdfRequestOptions = {
    templateCode: 'classic',
    palette: null,
    settings: OFFER_PDF_DEFAULT_SETTINGS,
    letter: { appeal: '', text: '' },
    documentNumber: '',
};

const user = { ID: '5', NAME: 'Пётр', LAST_NAME: 'Открывший', EMAIL: 'me@april.ru' } as IBXUser;
const assignee = { ID: '12', NAME: 'Анна', LAST_NAME: 'Ответственная', EMAIL: 'anna@april.ru' } as IBXUser;
const DEAL = { ID: 129487, TITLE: 'Сделка', ASSIGNED_BY_ID: '12' } as unknown as IBXDeal;
const RESPONSE = { links: [] } as unknown as OfferPdfGenerateResponse;

const deferred = <T>() => {
    let resolve: (value: T) => void = () => undefined;
    const promise = new Promise<T>(res => {
        resolve = res;
    });
    return { promise, resolve };
};

const flush = async () => {
    for (let step = 0; step < 5; step += 1) await Promise.resolve();
};

/** Сделка с другим ответственным открыта, стартовое чтение ответственного идёт. */
const makeStore = () => {
    const base = rootStateWithVariants([recordOf(1, 102, 'buh')], variantItems);
    const listenerMiddleware = createListenerMiddleware();
    setupDealAssigneeListener(listenerMiddleware);
    const store = configureStore({
        reducer: (current: RootState = base, action: UnknownAction): RootState => ({
            ...current,
            app: appReducer(current.app, action),
            offerDocument: offerDocumentReducer(current.offerDocument, action),
            documentProvider: documentProviderReducer(current.documentProvider, action),
        }),
        middleware: getDefault =>
            getDefault({ serializableCheck: false, immutableCheck: false }).prepend(listenerMiddleware.middleware),
    });
    const { app } = base;
    store.dispatch(
        appActions.setAppData({ domain: app.domain, user, deal: DEAL, company: app.bitrix.company, dealId: app.dealId }),
    );
    return store;
};

const sentManager = () => mocks.generate.mock.calls[0]?.[0]?.manager;

describe('PDF-КП: подписант — ответственный сделки', () => {
    beforeEach(() => {
        vi.resetAllMocks();
        resetEmployeeReads();
        vi.spyOn(console, 'warn').mockImplementation(() => undefined);
        mocks.generate.mockResolvedValue(RESPONSE);
    });
    afterEach(() => {
        vi.useRealTimers();
    });

    it('«Сформировать PDF» ждёт ответственного и подставляет его вместо менеджера из превью', async () => {
        const read = deferred<IBXUser[]>();
        mocks.getByIds.mockReturnValueOnce(read.promise);
        const store = makeStore();
        const preview = buildOfferPdfGenerateRequest(store.getState(), options)!;
        expect(preview.manager.name).toBe('Пётр Открывший');

        const pending = store.dispatch(generateOfferPdf(preview));
        await flush();
        expect(mocks.generate).not.toHaveBeenCalled();

        read.resolve([assignee]);
        expect(await pending).toEqual({ status: 'done', result: RESPONSE });
        expect(sentManager()?.name).toBe('Анна Ответственная');
        expect(sentManager()?.email).toBe('anna@april.ru');
    });

    it('не прочитался — окно подписи; PDF уходит за подписью текущего после «Подписать мной»', async () => {
        vi.useFakeTimers();
        mocks.getByIds.mockRejectedValue(new Error('network'));
        const store = makeStore();
        const preview = buildOfferPdfGenerateRequest(store.getState(), options)!;

        const pending = store.dispatch(generateOfferPdf(preview));
        await vi.runAllTimersAsync();
        expect(store.getState().app.signerConfirm).toEqual({ signerName: 'Пётр Открывший' });
        expect(mocks.generate).not.toHaveBeenCalled();

        store.dispatch(appActions.signerConfirmAnswered('self'));
        expect(await pending).toEqual({ status: 'done', result: RESPONSE });
        expect(sentManager()?.name).toBe('Пётр Открывший');
    });

    it('поставщика сменили, пока PDF готовился: номер не берётся, PDF на прежнего не уходит', async () => {
        const next = vi.spyOn(InvoiceCounterHelper.prototype, 'next').mockResolvedValue('INV-8');
        const read = deferred<IBXUser[]>();
        mocks.getByIds.mockReturnValueOnce(read.promise);
        const store = makeStore();
        const { offerDocument, documentProvider } = store.getState();
        store.dispatch(
            offerDocumentActions.setDefaults({ recipient: offerDocument.recipient, invoice: { needGeneralInvoice: true } }),
        );
        const preview = buildOfferPdfGenerateRequest(store.getState(), options)!;

        const pending = store.dispatch(generateOfferPdf(preview));
        store.dispatch(
            documentProvidertAC.setFetched({
                providers: [{ ...documentProvider.current!, id: '2', name: 'Другой' }],
                currentId: '2',
            }),
        );
        read.resolve([assignee]);

        expect(await pending).toEqual({
            status: 'error',
            error: 'Поставщика сменили, пока готовился PDF. Сформируйте ещё раз.',
        });
        expect(next).not.toHaveBeenCalled();
        expect(mocks.generate).not.toHaveBeenCalled();
    });

    it('прочитанный ответственный меняет ключ превью: превью перерисуется', async () => {
        mocks.getByIds.mockResolvedValue([assignee]);
        const store = makeStore();
        const before = buildOfferPdfGenerateRequest(store.getState(), options)!;
        await vi.waitFor(() => expect(store.getState().app.bitrix.assigneeStatus).toBe('ready'));
        const after = buildOfferPdfGenerateRequest(store.getState(), options)!;
        expect(after.manager.name).toBe('Анна Ответственная');
        expect(offerPdfRequestKey(after)).not.toBe(offerPdfRequestKey(before));
    });
});
