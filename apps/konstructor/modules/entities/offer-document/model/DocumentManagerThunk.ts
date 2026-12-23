import type { AppThunk } from '@/modules/app/model/store';
import { confirmDocumentSigner, type EmployeeReadOptions } from '../../deal';
import type { OfferManager } from '../../document-payload';
import { managerFromBxUser } from '../lib/manager.util';

/**
 * Менеджер документа перед отправкой: имя, почта, телефон и должность
 * подписанта. Ответственный сделки читается — ждём (не дольше общего предела);
 * прочитать не удалось — менеджер подтверждает подпись своим именем в окне
 * (confirmDocumentSigner) или просит прочитать ещё раз.
 */
export const ensureDocumentManager =
    (options?: EmployeeReadOptions): AppThunk<Promise<OfferManager>> =>
    async dispatch =>
        managerFromBxUser(await dispatch(confirmDocumentSigner(options)));
