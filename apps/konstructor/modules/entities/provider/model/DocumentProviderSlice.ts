import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
// прямым путём: баррель тянет thunk'и
import { serviceOfferActions } from '../../service-offer/model/ServiceOfferSlice';
import type { Provider } from './dto';

export type DocumentProviderStatus = 'idle' | 'loading' | 'ready' | 'error';

export interface DocumentProviderState {
    items: Provider[];
    /** Выбранный поставщик — от него зависит налог (withTax) и реквизиты документов. */
    current: Provider | null;
    status: DocumentProviderStatus;
    error: string | null;
    /**
     * Поставщика выбрали в этой сессии: менеджер или откат формы счёта. Поле
     * сделки и слепок его больше не перебивают, даже пока запись в сделку в
     * пути или если она не удалась.
     */
    pinned: boolean;
    /**
     * Выбор сделан, пока портал не загружен: ключа поля `document_provider`
     * ещё нет. Запись последнего выбора ждёт портал (слушатель initPortal).
     */
    dealWritePending: boolean;
}

/** Выбор поставщика в этой сессии: кто выбрал и сменился ли поставщик. */
export interface ProviderChosenPayload {
    /** Выбрал менеджер; false — откат формы счёта */
    byManager: boolean;
    /** Id поставщика стал другим */
    changed: boolean;
    /** Поставщик до выбора; null — его не было */
    previousId: string | null;
}

const initialState: DocumentProviderState = {
    items: [],
    current: null,
    status: 'idle',
    error: null,
    pinned: false,
    dealWritePending: false,
};

export const documentProviderSlice = createSlice({
    name: 'documentProvider',
    initialState,
    reducers: {
        /** Загрузка для сделки из плейсмента: выбор прошлой сессии больше не держится */
        loading(state: DocumentProviderState) {
            state.status = 'loading';
            state.error = null;
            state.pinned = false;
            state.dealWritePending = false;
        },
        /**
         * Список загружен; текущий — выбор этой сессии, иначе переданный id,
         * иначе прежний, иначе первый. Выбор сессии сильнее id из настроек
         * пользователя: список мог прийти позже выбора.
         */
        setFetched(
            state: DocumentProviderState,
            action: PayloadAction<{ providers: Provider[]; currentId: string | null }>,
        ) {
            const { providers, currentId } = action.payload;
            const sessionId = state.pinned ? (state.current?.id ?? null) : null;
            const wantedId = sessionId ?? currentId ?? state.current?.id ?? null;
            state.items = providers;
            state.current =
                providers.find(provider => provider.id === wantedId) ??
                providers[0] ??
                null;
            state.status = 'ready';
            state.error = null;
        },
        setCurrent(state: DocumentProviderState, action: PayloadAction<string>) {
            state.current =
                state.items.find(provider => provider.id === action.payload) ??
                state.current;
        },
        /**
         * Поставщика выбрали в этой сессии (идёт после setCurrent). Что устарело
         * от прежнего поставщика, решают слушатели по `byManager` и `changed`.
         */
        // eslint-disable-next-line @typescript-eslint/no-unused-vars -- полезная нагрузка нужна слушателям
        chosen(state: DocumentProviderState, _action: PayloadAction<ProviderChosenPayload>) {
            state.pinned = true;
        },
        /** Запись выбора в сделку ждёт портал */
        dealWriteDeferred(state: DocumentProviderState) {
            state.dealWritePending = true;
        },
        /** Отложенная запись ушла или писать некуда (портал упал) */
        dealWriteSettled(state: DocumentProviderState) {
            state.dealWritePending = false;
        },
        failed(state: DocumentProviderState, action: PayloadAction<string>) {
            state.status = 'error';
            state.error = action.payload;
        },
    },
    extraReducers: builder => {
        // выбор, сделанный в одном периоде отдела сервиса, за другой период не держится
        builder.addCase(serviceOfferActions.periodOpened, state => {
            state.pinned = false;
            state.dealWritePending = false;
        });
    },
});

export const documentProvidertAC = documentProviderSlice.actions;
export const documentProviderReducer = documentProviderSlice.reducer;
