import type { ListenerMiddlewareInstance } from '@reduxjs/toolkit';
// прямыми путями: слушателю нужны только действия слайсов
import { rowSetActions } from '@/modules/entities/row-set/model/RowSetSlice';
import { snapshotActions } from '@/modules/entities/snapshot/model/SnapshotSlice';
import { appActions } from '../AppSlice';
import type { AppDispatch, RootState } from '../store';

/**
 * Сделка открыта заново (setAppData: старт или ⟳): записи слепка прежней
 * сессии не в счёт (слепок прочитается снова), неприменённый черновик
 * «Параметров» с экспресс-счёта забыт. Флаг экспресса снимает сам редьюсер app.
 */
export function setupSessionResetListener(listenerMiddleware: ListenerMiddlewareInstance) {
    listenerMiddleware.startListening.withTypes<RootState, AppDispatch>()({
        actionCreator: appActions.setAppData,
        effect: (_action, listenerApi) => {
            listenerApi.dispatch(snapshotActions.savedInSessionReset());
            listenerApi.dispatch(rowSetActions.setParamsDraft(null));
        },
    });
}
