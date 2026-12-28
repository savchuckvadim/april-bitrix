import type { ListenerMiddlewareInstance } from '@reduxjs/toolkit';
import type { AlertLevels } from '@/modules/entities/composition';
import { compositionViewActions } from '@/modules/features/composition-editor/model/CompositionViewSlice';
import type { AppDispatch, RootState } from '../store';

/** Строгость предупреждений, заданная на портале для отдела этой сделки. */
export const departmentAlertLevels = (state: RootState): AlertLevels =>
    state.appSettings.config.alertLevels[state.rowSet.context.serviceDepartment ? 'service' : 'sales'];

/**
 * Настройки портала пришли или отдел сделки стал известен → строгость в срез
 * вида наполнения. Экраны сборки общие с публичной версией, где настроек
 * портала нет, поэтому они читают только этот срез.
 */
export function setupAlertLevelsListener(listenerMiddleware: ListenerMiddlewareInstance) {
    listenerMiddleware.startListening.withTypes<RootState, AppDispatch>()({
        predicate: (_action, current, previous) =>
            departmentAlertLevels(current) !== departmentAlertLevels(previous),
        effect: (_action, listenerApi) => {
            listenerApi.dispatch(
                compositionViewActions.setPortalAlerts(departmentAlertLevels(listenerApi.getState())),
            );
        },
    });
}
