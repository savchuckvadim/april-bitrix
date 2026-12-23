import { isAnyOf, type ListenerMiddlewareInstance } from '@reduxjs/toolkit';
import { notifySignerFallback, readAssignee, signerPlanOf } from '@/modules/entities/deal';
import { appActions } from '../AppSlice';
import type { AppDispatch, RootState } from '../store';

/**
 * Сделка известна (старт или создана из конструктора) → ответственный для
 * подписи документов. Правило подписанта — signerPlanOf: сделки нет или её
 * ответственный и есть текущий пользователь — читать нечего (статус `none`
 * выставил редьюсер); другой сотрудник — один user.get по ID. Потоки
 * формирования ждут это чтение (ensureDocumentSigner) и молча за текущего
 * пользователя не подписывают.
 *
 * Ответственный так и не прочитался при формировании → предупреждение менеджеру.
 */
export function setupDealAssigneeListener(
    listenerMiddleware: ListenerMiddlewareInstance,
) {
    const typed = listenerMiddleware.startListening.withTypes<RootState, AppDispatch>();

    typed({
        matcher: isAnyOf(appActions.setAppData, appActions.setDeal),
        effect: async (_action, listenerApi) => {
            // прежнее чтение (другая сделка) не должно перетереть новое
            listenerApi.cancelActiveListeners();
            const plan = signerPlanOf(listenerApi.getState().app.bitrix);
            if (plan.kind === 'self') return;
            // pause бросает при отмене: устаревший ответ в стор не попадёт
            const assignee = await listenerApi.pause(readAssignee(plan.assigneeId));
            listenerApi.dispatch(
                assignee ? appActions.assigneeLoaded(assignee) : appActions.assigneeFailed(plan.assigneeId),
            );
        },
    });

    typed({
        actionCreator: appActions.documentSignerFallback,
        effect: () => notifySignerFallback(),
    });
}
