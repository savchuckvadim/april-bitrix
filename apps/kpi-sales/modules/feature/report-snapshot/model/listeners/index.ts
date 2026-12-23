import type { ListenerMiddlewareInstance } from '@reduxjs/toolkit';
import type {
    AppDispatch,
    RootState,
    ThunkExtraArgument,
} from '@/modules/app/model/store';
import { startSnapshotSaveListeners } from './snapshot-save.listener';
import { startSnapshotShowListeners } from './snapshot-show.listener';

/**
 * Снимки последних цифр в браузере: показ при запросе нового ключа и запись
 * по свежему ответу. Запросы и WS о снимках не знают.
 */
export const startReportSnapshotListeners = (
    listener: ListenerMiddlewareInstance<
        RootState,
        AppDispatch,
        ThunkExtraArgument
    >,
) => {
    startSnapshotShowListeners(listener);
    startSnapshotSaveListeners(listener);
};
