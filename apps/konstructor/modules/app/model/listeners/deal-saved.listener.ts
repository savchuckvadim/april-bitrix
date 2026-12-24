import type { ListenerMiddlewareInstance } from '@reduxjs/toolkit';
import { snapshotActions } from '@/modules/entities/snapshot';
// прямыми путями, мимо барреля с UI: слушатели попадают в бандл оболочки
import { dealSendActions } from '@/modules/features/deal-send/model/DealSendSlice';
import { takeRestoredBuild } from '@/modules/features/deal-send/model/saved-build';
import type { AppDispatch, RootState } from '../store';

/**
 * Слепок сделки разложен → запоминаем, что лежит в сделке: переход к документам
 * сохраняет её, только если сборка с тех пор менялась. Варианты и «Избранное»
 * это действие не шлют: их сборки в сделке ещё нет. Регистрируется последним,
 * после слушателей, которые раскладывают черновики документов.
 */
export function setupDealSavedListener(listenerMiddleware: ListenerMiddlewareInstance) {
    listenerMiddleware.startListening.withTypes<RootState, AppDispatch>()({
        actionCreator: snapshotActions.documentsRestored,
        effect: (_action, listenerApi) => {
            listenerApi.dispatch(dealSendActions.saved(takeRestoredBuild(listenerApi.getState())));
        },
    });
}
