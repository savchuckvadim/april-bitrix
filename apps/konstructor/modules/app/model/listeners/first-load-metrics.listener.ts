import type {
    ListenerMiddlewareInstance,
    UnknownAction,
} from '@reduxjs/toolkit';
import { FIRST_LOAD_STAGE, type FirstLoadStage } from '@workspace/app-metrics';
import { initCatalog } from '@/modules/entities/catalog';
import { firstLoad } from '../../lib/metrics/first-load';
import { appActions } from '../AppSlice';
import type { RootState } from '../store';

/** Слепок сделки прочитан: разложен, отсутствует или не прочитался. */
const isSnapshotSettled = (state: RootState): boolean => {
    const { status } = state.snapshot;
    return status === 'restored' || status === 'none' || status === 'error';
};

/** Замер не важнее приложения: сбой эффекта не попадает в консоль. */
const safely = (run: () => void): void => {
    try {
        run();
    } catch {
        // молча
    }
};

/**
 * Стадии первой загрузки по действиям стора и её ошибка инициализации.
 * Конец замера (экран входа показан) — reportEntryTarget из входа.
 */
export const startFirstLoadMetricsListener = (
    listener: ListenerMiddlewareInstance,
) => {
    const mark = (
        matches: (action: UnknownAction) => boolean,
        stage: FirstLoadStage,
    ) =>
        listener.startListening({
            predicate: action => matches(action),
            effect: () => safely(() => firstLoad.mark(stage)),
        });

    mark(appActions.portalSessionReady.match, FIRST_LOAD_STAGE.sessionReady);
    mark(initCatalog.fulfilled.match, FIRST_LOAD_STAGE.catalogReady);
    mark(appActions.setAppData.match, FIRST_LOAD_STAGE.appData);

    listener.startListening({
        predicate: (_action, current, previous) =>
            isSnapshotSettled(current as RootState) &&
            !isSnapshotSettled(previous as RootState),
        effect: () =>
            safely(() => firstLoad.mark(FIRST_LOAD_STAGE.snapshotReady)),
    });

    listener.startListening({
        predicate: action => appActions.setInitializedError.match(action),
        effect: () => safely(() => firstLoad.failed()),
    });
};
