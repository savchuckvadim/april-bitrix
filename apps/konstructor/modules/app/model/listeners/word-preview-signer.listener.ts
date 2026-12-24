import type { ListenerMiddlewareInstance } from '@reduxjs/toolkit';
// прямыми путями, мимо баррелей с UI: слушатели попадают в бандл оболочки
import { selectDocumentSignerId } from '@/modules/entities/deal/lib/utils/select-document-signer.util';
import { wordTemplatePdfPreviewAC } from '@/modules/entities/offer-template-word/model/WordTemplatePdfPreviewSlice';
import type { AppDispatch, RootState } from '../store';

/**
 * Превью Word стало готовым → сверяем подписанта: ответственный сделки мог
 * прочитаться, пока превью собиралось (starting/polling), и тогда в готовом
 * превью подпись прежняя. Подписант другой — превью помечается устаревшим.
 * Готовое превью и так устаревает по assigneeLoaded (isOfferPreviewStale).
 */
export function setupWordPreviewSignerListener(listenerMiddleware: ListenerMiddlewareInstance) {
    listenerMiddleware.startListening.withTypes<RootState, AppDispatch>()({
        predicate: action =>
            wordTemplatePdfPreviewAC.setPreviewPatch.match(action) && action.payload.previewPhase === 'ready',
        effect: (_action, listenerApi) => {
            const state = listenerApi.getState();
            const preview = state.wordTemplatePdfPreview;
            if (preview.needUpdate || preview.previewSignerId === selectDocumentSignerId(state)) return;
            listenerApi.dispatch(wordTemplatePdfPreviewAC.setNeedUpdate(true));
        },
    });
}
