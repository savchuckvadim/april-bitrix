import type { AppThunk } from '@/modules/app/model/store';
import { ensureDocumentSigner } from '../../deal';
import type { OfferManager } from '../../document-payload';
import { selectDocumentManager } from '../lib/manager.util';

/**
 * Менеджер документа перед отправкой: ждёт подписанта (ensureDocumentSigner —
 * ответственный сделки, пока он читается) и отдаёт его имя, почту, телефон и
 * должность. Не прочитался — текущий пользователь, предупреждение покажет слушатель.
 */
export const ensureDocumentManager = (): AppThunk<Promise<OfferManager>> => async (dispatch, getState) => {
    await dispatch(ensureDocumentSigner());
    return selectDocumentManager(getState());
};
