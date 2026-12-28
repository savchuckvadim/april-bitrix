import { createSelector, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import {
    DEFAULT_ALERT_LEVELS,
    effectiveAlertLevels,
    type AlertLevels,
} from '@/modules/entities/composition';
import {
    DEFAULT_COMPOSITION_VIEW,
    type CompositionViewOwner,
    type CompositionViewSettings,
} from './types';

export interface CompositionViewState {
    settings: CompositionViewSettings;
    /** Владельца задаёт слой приложения; без него настройка живёт только в браузере */
    owner: CompositionViewOwner | null;
    /**
     * Строгость предупреждений, заданная на портале для отдела сделки. Её кладёт
     * слой приложения; в публичной версии настроек портала нет, и остаются
     * обычные предупреждения.
     */
    portalAlerts: AlertLevels;
}

const initialState: CompositionViewState = {
    settings: DEFAULT_COMPOSITION_VIEW,
    owner: null,
    portalAlerts: DEFAULT_ALERT_LEVELS,
};

/**
 * Вид наполнения — в сторе, а не в состоянии редактора: панель шага «Комплект»
 * и окно товара на «Ценах» монтируются отдельно, а настройка у них одна.
 */
const compositionViewSlice = createSlice({
    name: 'compositionView',
    initialState,
    reducers: {
        set(state: CompositionViewState, action: PayloadAction<CompositionViewSettings>) {
            state.settings = action.payload;
        },
        setOwner(state: CompositionViewState, action: PayloadAction<CompositionViewOwner | null>) {
            state.owner = action.payload;
        },
        setPortalAlerts(state: CompositionViewState, action: PayloadAction<AlertLevels>) {
            state.portalAlerts = action.payload;
        },
    },
});

export const compositionViewReducer = compositionViewSlice.reducer;
export const compositionViewActions = compositionViewSlice.actions;

export interface WithCompositionView {
    compositionView: CompositionViewState;
}

export const selectCompositionView = (state: WithCompositionView): CompositionViewSettings =>
    state.compositionView.settings;

export const selectCompositionViewOwner = (state: WithCompositionView): CompositionViewOwner | null =>
    state.compositionView.owner;

export const selectPortalAlertLevels = (state: WithCompositionView): AlertLevels =>
    state.compositionView.portalAlerts;

/** Действующая строгость предупреждений: личный выбор сотрудника, без него портальная. */
export const selectAlertLevels = createSelector(
    [selectPortalAlertLevels, (state: WithCompositionView) => state.compositionView.settings.alerts],
    effectiveAlertLevels,
);
