import { isAnyOf, type ListenerMiddlewareInstance } from '@reduxjs/toolkit';
import { readEmployee, signerPlanOf, signerSourceOf } from '@/modules/entities/deal';
import { appActions } from '../AppSlice';
import type { AppDispatch, RootState } from '../store';

/**
 * Сделка известна (старт, создана или прочитана из конструктора) →
 * ответственный для подписи документов. Правило подписанта — signerPlanOf:
 * сделки нет или её ответственный и есть текущий пользователь — читать нечего;
 * сделка задана, но не прочиталась — ответственный неизвестен (статус `failed`
 * выставил редьюсер); другой сотрудник — один user.get по ID. Потоки
 * формирования ждут это чтение (ensureDocumentSigner), запасной ход
 * подтверждает менеджер.
 */
export function setupDealAssigneeListener(
    listenerMiddleware: ListenerMiddlewareInstance,
) {
    listenerMiddleware.startListening.withTypes<RootState, AppDispatch>()({
        matcher: isAnyOf(appActions.setAppData, appActions.setDeal),
        effect: async (_action, listenerApi) => {
            // прежнее чтение (другая сделка) не должно перетереть новое
            listenerApi.cancelActiveListeners();
            const plan = signerPlanOf(signerSourceOf(listenerApi.getState().app));
            if (plan.kind !== 'assignee') return;
            // pause бросает при отмене: устаревший ответ в стор не попадёт
            const read = await listenerApi.pause(readEmployee(plan.assigneeId));
            listenerApi.dispatch(
                read.kind === 'found'
                    ? appActions.assigneeLoaded(read.user)
                    : appActions.assigneeFailed(plan.assigneeId),
            );
        },
    });
}
