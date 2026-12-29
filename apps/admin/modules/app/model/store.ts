import {
    Action,
    combineReducers,
    configureStore,
    createListenerMiddleware,
    ListenerMiddlewareInstance,
    Middleware,
    ThunkAction,
} from '@reduxjs/toolkit';

import { appReducer } from './slice/AppSlice';
import { errorHandler } from '../lib/error-handler';
import { startStoreListeners } from './listeners/start-store-listeners';
// Прямой путь до слайса, без бареля entities/portal: модуль стора выполняется
// на старте приложения, и барель затащил бы в его граф ещё и хуки портала,
// которые сами импортируют стор через '@/modules/app'.
import { portalReducer } from '@/modules/entities/portal/model/slice/PortalSlice';

const listenerMiddleware = createListenerMiddleware();

// Middleware для обработки ошибок
const errorMiddleware: Middleware = storeAPI => next => action => {
    try {
        return next(action);
    } catch (error) {
        console.error('Redux Error:', error);
        // Обрабатываем ошибку через ErrorHandler
        errorHandler.handleAsyncError(error);
        return next(action);
    }
};


const rootReducer = combineReducers({
    app: appReducer,

    //entities
    portal: portalReducer,
});

export const setupStore = () => {
    // startPortalClientListener(listenerMiddleware);
    // startBxAppPortalListener(listenerMiddleware);
    return configureStore({
        reducer: rootReducer,
        middleware: getDefaultMiddleware =>
            getDefaultMiddleware()
                .concat(errorMiddleware)
                .concat(listenerMiddleware.middleware),
        // .concat(portalAPI.middleware)
        // .concat(infoblockAPI.middleware)

        // .concat(reportMiddleware)
    });
};

//listeners
// portalListener();

// Тип для thunk
export type AppThunk<ReturnType = void> = ThunkAction<
    ReturnType,
    RootState,
    undefined,
    Action<string>
>;

export type RootState = ReturnType<typeof rootReducer>;
export type AppStore = ReturnType<typeof setupStore>;
export type AppDispatch = AppStore['dispatch'];
export type AppGetState = AppStore['getState'];

export const store = setupStore();

// Регистрация листенеров после setupStore: они типизированы стором, и до его
// создания подписываться не на что.
startStoreListeners(
    listenerMiddleware as ListenerMiddlewareInstance<RootState, AppDispatch>,
);
