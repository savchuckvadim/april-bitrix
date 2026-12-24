import type { ListenerMiddlewareInstance } from '@reduxjs/toolkit';
import { documentProvidertAC } from '@/modules/entities/provider';
import {
    isSameInvoiceNumberOwner,
    persistDealProvider,
    snapshotActions,
    syncDealProvider,
} from '@/modules/entities/snapshot';
import type { AppDispatch, RootState } from '../store';

/**
 * Номер счёта получил поставщика → пара дописывается в слепок сделки сразу,
 * следующего сохранения не ждёт: после перезагрузки номер снова принадлежит
 * тому, кому выдан. Остальное в слепке остаётся прежним, запись в фоне. Та же
 * пара (менеджер вышел из поля, номер не менялся) повторно не пишется.
 *
 * Откат формы счёта вернул прежнего поставщика → он возвращается и в слепок,
 * номер перед этим сверяется со сделкой.
 * Смену менеджером пишет setupProviderChangeListener, когда владелец прежнего
 * номера выяснен.
 */
export function setupInvoiceOwnerListener(listenerMiddleware: ListenerMiddlewareInstance) {
    const typed = listenerMiddleware.startListening.withTypes<RootState, AppDispatch>();
    typed({
        actionCreator: snapshotActions.invoiceNumberOwned,
        effect: (action, listenerApi) => {
            const previous = listenerApi.getOriginalState().snapshot.invoiceNumberOwner;
            if (isSameInvoiceNumberOwner(previous, action.payload)) return;
            void listenerApi.dispatch(persistDealProvider());
        },
    });
    typed({
        actionCreator: documentProvidertAC.chosen,
        effect: (action, listenerApi) => {
            const { byManager, changed, previousId } = action.payload;
            if (byManager || !changed) return;
            void listenerApi.dispatch(previousId ? syncDealProvider(previousId) : persistDealProvider());
        },
    });
}
