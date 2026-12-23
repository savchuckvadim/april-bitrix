import { beforeEach, describe, expect, it, vi } from 'vitest';
import { configureStore, createListenerMiddleware, type UnknownAction } from '@reduxjs/toolkit';
import type { IBXDeal } from '@bitrix/index';
import type { IBXUser } from '@bitrix/domain/interfaces/bitrix.interface';
import { recordOf, variantItems } from '@/modules/entities/offer-document/lib/__fixtures__/variant-records';
import { rootStateWithVariantsAndTemplate } from '@/modules/entities/offer-document/lib/__fixtures__/variants-state';
import { requestWordTemplatePdfPreview } from '@/modules/entities/offer-template-word/model/thunks/word-template-preview-thunk';
import { wordTemplatePdfPreviewReducer } from '@/modules/entities/offer-template-word/model/WordTemplatePdfPreviewSlice';
import { OfferWordEphemeralPdfStatusEnum } from '@/modules/entities/offer-template-word/types/ephemeral-pdf-types';
import { appActions, appReducer } from '../../AppSlice';
import type { RootState } from '../../store';
import { setupWordPreviewSignerListener } from '../word-preview-signer.listener';

/**
 * Превью Word собиралось с текущим пользователем, а ответственный сделки
 * прочитался, пока шёл опрос (starting/polling): после готовности превью
 * помечается устаревшим — в нём подпись прежняя. Подписант не сменился —
 * превью остаётся как есть.
 */
const mocks = vi.hoisted(() => ({
    start: vi.fn<() => Promise<{ operationId: string }>>(),
    getStatus: vi.fn<() => Promise<{ status: string; pdfBase64?: string; mimeType?: string; fileName?: string }>>(),
}));

vi.mock('@/modules/entities/offer-template-word/lib/api/pdf-preview.api', () => ({
    offerWordPdfPreviewHttp: { start: mocks.start, getStatus: mocks.getStatus, stop: vi.fn() },
}));

const user = { ID: '5', NAME: 'Пётр', LAST_NAME: 'Открывший' } as IBXUser;
const assignee = { ID: '12', NAME: 'Анна', LAST_NAME: 'Ответственная' } as IBXUser;
const DEAL = { ID: 129487, TITLE: 'Сделка', ASSIGNED_BY_ID: '12' } as unknown as IBXDeal;
const READY = { status: OfferWordEphemeralPdfStatusEnum.READY, pdfBase64: 'JVBERi0=', fileName: 'preview.pdf' };

/** Сделка с другим ответственным открыта, ответственный ещё не прочитан. */
const makeStore = () => {
    const base = rootStateWithVariantsAndTemplate([recordOf(1, 102, 'buh')], variantItems);
    const listenerMiddleware = createListenerMiddleware();
    setupWordPreviewSignerListener(listenerMiddleware);
    const store = configureStore({
        reducer: (current: RootState = base, action: UnknownAction): RootState => ({
            ...current,
            app: appReducer(current.app, action),
            wordTemplatePdfPreview: wordTemplatePdfPreviewReducer(current.wordTemplatePdfPreview, action),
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

describe('превью Word: подписант сменился, пока превью собиралось', () => {
    beforeEach(() => {
        vi.resetAllMocks();
        mocks.start.mockResolvedValue({ operationId: 'op-1' });
    });

    it('ответственный прочитался во время опроса — готовое превью устарело', async () => {
        const store = makeStore();
        mocks.getStatus.mockImplementationOnce(async () => {
            store.dispatch(appActions.assigneeLoaded(assignee));
            return READY;
        });

        await store.dispatch(requestWordTemplatePdfPreview());

        const preview = store.getState().wordTemplatePdfPreview;
        expect(preview.previewPhase).toBe('ready');
        expect(preview.previewSignerId).toBe(5);
        expect(preview.needUpdate).toBe(true);
    });

    it('подписант тот же — превью остаётся как есть', async () => {
        const store = makeStore();
        mocks.getStatus.mockResolvedValueOnce(READY);

        await store.dispatch(requestWordTemplatePdfPreview());

        const preview = store.getState().wordTemplatePdfPreview;
        expect(preview.previewPhase).toBe('ready');
        expect(preview.needUpdate).toBe(false);
    });
});
