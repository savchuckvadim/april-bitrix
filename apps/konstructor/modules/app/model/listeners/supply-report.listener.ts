import type { ListenerMiddlewareInstance } from '@reduxjs/toolkit';
// прямыми путями, мимо барреля: в бандл оболочки идут только действия и лёгкие thunk'и
import { snapshotActions } from '@/modules/entities/snapshot/model/SnapshotSlice';
import {
    flushSupplyFieldsToDeal,
    restoreSupplyDraft,
} from '@/modules/entities/supply-report-document/model/SupplyFieldThunk';
import { appActions } from '../AppSlice';
import type { AppDispatch, RootState } from '../store';

/** Типизированная регистрация: без `as unknown as` на каждом слушателе. */
const typed = (listenerMiddleware: ListenerMiddlewareInstance) =>
    listenerMiddleware.startListening.withTypes<RootState, AppDispatch>();

/**
 * Блок «Поставка» отчёта о поставке между открытиями сделки:
 * - слепок сделки или периода сервисного отдела разложен → его черновик
 *   заменяет текущий (слепок без черновика даёт пустой);
 * - сделка создана из компании → правленные до неё поля блока дописываются
 *   в неё.
 */
export function setupSupplyReportListeners(listenerMiddleware: ListenerMiddlewareInstance) {
    typed(listenerMiddleware)({
        actionCreator: snapshotActions.documentsRestored,
        effect: (action, listenerApi) => {
            listenerApi.dispatch(restoreSupplyDraft(action.payload.supplyReport ?? {}));
        },
    });
    typed(listenerMiddleware)({
        actionCreator: appActions.setDeal,
        effect: async (_action, listenerApi) => {
            await listenerApi.dispatch(flushSupplyFieldsToDeal());
        },
    });
}
