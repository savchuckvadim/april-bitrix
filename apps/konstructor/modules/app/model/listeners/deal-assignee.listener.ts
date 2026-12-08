import { isAnyOf, type ListenerMiddlewareInstance } from '@reduxjs/toolkit';
import { readAssignee, resolveAssigneeId } from '@/modules/entities/deal';
import { appActions } from '../AppSlice';
import type { AppDispatch, RootState } from '../store';

/**
 * Сделка известна (старт или создана из конструктора) → ответственный для
 * подписи документов. Это текущий пользователь — читать нечего; другой — один
 * user.get по ID. Пока не прочитан, документы подписывает текущий пользователь.
 */
export function setupDealAssigneeListener(
    listenerMiddleware: ListenerMiddlewareInstance,
) {
    listenerMiddleware.startListening.withTypes<RootState, AppDispatch>()({
        matcher: isAnyOf(appActions.setAppData, appActions.setDeal),
        effect: async (_action, listenerApi) => {
            // прежнее чтение (другая сделка) не должно перетереть новое
            listenerApi.cancelActiveListeners();
            const { deal, company, user } = listenerApi.getState().app.bitrix;
            const assigneeId = resolveAssigneeId(deal, company);
            if (!assigneeId || assigneeId === Number(user?.ID)) {
                listenerApi.dispatch(appActions.setAssignedUser(null));
                return;
            }
            // pause бросает при отмене: устаревший ответ в стор не попадёт
            const assignee = await listenerApi.pause(readAssignee(assigneeId));
            listenerApi.dispatch(appActions.setAssignedUser(assignee));
        },
    });
}
