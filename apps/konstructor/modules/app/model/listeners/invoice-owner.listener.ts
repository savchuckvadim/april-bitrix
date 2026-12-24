import type { ListenerMiddlewareInstance } from '@reduxjs/toolkit';
import { findMainRow } from '@/modules/entities/row-set';
import { saveSnapshot, snapshotActions } from '@/modules/entities/snapshot';
import type { AppDispatch, RootState } from '../store';

/**
 * Пару «номер счёта — поставщик» есть куда записать: сделка известна, сборка в
 * сторе. Пока слепок сделки читается, пара пришла из него самого; слепок не
 * прочитался — запись затёрла бы сборку, которую менеджер не видит.
 */
const canPersistOwner = (state: RootState): boolean =>
    Boolean(state.app.dealId && state.app.domain && findMainRow(state.rowSet.general)) &&
    (state.snapshot.status === 'restored' || state.snapshot.status === 'none');

/**
 * Номер счёта получил поставщика → слепок сделки пишется сразу, следующего
 * сохранения не ждёт: после перезагрузки номер снова принадлежит тому, кому
 * выдан. Вариант при этом не пишется: сборка не менялась. Запись в фоне, сбой
 * повторит ближайшее сохранение сделки.
 */
export function setupInvoiceOwnerListener(listenerMiddleware: ListenerMiddlewareInstance) {
    listenerMiddleware.startListening.withTypes<RootState, AppDispatch>()({
        actionCreator: snapshotActions.invoiceNumberOwned,
        effect: (_action, listenerApi) => {
            if (!canPersistOwner(listenerApi.getState())) return;
            void listenerApi.dispatch(saveSnapshot({ variantsWrittenByCaller: true }));
        },
    });
}
