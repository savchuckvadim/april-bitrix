import {
    Action,
    combineReducers,
    configureStore,
    createListenerMiddleware,
    Middleware,
    ThunkAction,
} from '@reduxjs/toolkit';

import { appReducer } from './slice/AppSlice';
import { errorHandler } from '../lib/error-handler';
import { authReducer } from '@/modules/processes/auth';
import { portalReducer } from '@/modules/entities/portal/model';
import { startPortalClientListener } from '@/modules/entities/portal/model/listener/PortalClientListener';
import { startBxAppPortalListener } from '@/modules/entities/bx-app/model/listener/BxAppPortalListener';
import { bxAppReducer } from '@/modules/entities/bx-app/model/slice/BxAppSlice';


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
    auth: authReducer,


    //entities
    portal: portalReducer,
    bxApp: bxAppReducer,
});

export const setupStore = () => {
    startPortalClientListener(listenerMiddleware);
    startBxAppPortalListener(listenerMiddleware);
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

//@ts-ignore
// window.eventStore = store;
