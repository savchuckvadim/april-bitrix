import type { IBXUser } from '@bitrix/domain/interfaces/bitrix.interface';
import { appActions } from '@/modules/app/model/AppSlice';
import type { AppThunk } from '@/modules/app/model/store';
import { readAssigneeWithRetry, type AssigneeRetryOptions } from '../lib/service/assignee-read.service';
import { isCurrentAssignee, signerPlanOf } from '../lib/utils/document-signer.util';
import { selectDocumentSigner } from '../lib/utils/select-document-signer.util';

/**
 * Подписант перед формированием документа. Сделки нет или ответственный и есть
 * текущий пользователь — сразу текущий. Ответственный прочитан — сразу он.
 * Читается — ждём того же запроса; не прочитался — читаем ещё раз с повторами.
 * Так и не прочитался — документ подписывает текущий пользователь, и менеджер
 * получает предупреждение (действие documentSignerFallback). Новых запросов на
 * старте приложения thunk не добавляет: он зовётся только из потоков формирования.
 */
export const ensureDocumentSigner =
    (options?: AssigneeRetryOptions): AppThunk<Promise<IBXUser | null>> =>
    async (dispatch, getState) => {
        const bitrix = getState().app.bitrix;
        const plan = signerPlanOf(bitrix);
        if (plan.kind === 'self' || bitrix.assigneeStatus === 'ready') {
            return selectDocumentSigner(getState());
        }
        const assignee = await readAssigneeWithRetry(plan.assigneeId, options);
        if (assignee) {
            dispatch(appActions.assigneeLoaded(assignee));
        } else if (isCurrentAssignee(getState().app.bitrix, plan.assigneeId)) {
            dispatch(appActions.assigneeFailed(plan.assigneeId));
            // параллельное чтение могло успеть: предупреждаем, только если подписывает текущий
            if (getState().app.bitrix.assigneeStatus === 'failed') {
                dispatch(appActions.documentSignerFallback({ assigneeId: plan.assigneeId }));
            }
        }
        return selectDocumentSigner(getState());
    };
