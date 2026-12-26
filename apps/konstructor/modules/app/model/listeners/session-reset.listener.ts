import type { ListenerMiddlewareInstance } from '@reduxjs/toolkit';
// прямым путём: слушателю нужно только действие слайса
import { rowSetActions } from '@/modules/entities/row-set/model/RowSetSlice';
import { appActions } from '../AppSlice';
import type { AppDispatch, RootState } from '../store';

/**
 * Приложение инициализировано заново (setAppData: старт или ⟳): неприменённый
 * черновик «Параметров» с экспресс-счёта забыт, флаг экспресса снимает сам
 * редьюсер app. Признак «слепок записан в этой сессии» остаётся: стор живёт
 * одну сделку, а ⟳ слепок заново не читает — без признака сделка с записанной
 * сборкой выглядела бы пустой, и экспресс-счёт перезаписал бы её.
 */
export function setupSessionResetListener(listenerMiddleware: ListenerMiddlewareInstance) {
    listenerMiddleware.startListening.withTypes<RootState, AppDispatch>()({
        actionCreator: appActions.setAppData,
        effect: (_action, listenerApi) => {
            listenerApi.dispatch(rowSetActions.setParamsDraft(null));
        },
    });
}
