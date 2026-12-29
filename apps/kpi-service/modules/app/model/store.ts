import {
    Action,
    AnyAction,
    combineReducers,
    configureStore,
    createListenerMiddleware,
    Dispatch,
    ListenerMiddlewareInstance,
    Middleware,
    MiddlewareAPI,
    ThunkAction,
} from '@reduxjs/toolkit';
import { appReducer } from './AppSlice';
// import { departmentAPI } from "@/modules/entities/departament";
import departmentReducer from '@/modules/entities/departament/model/departament-slice';
import reportReducer from '@/modules/entities/report/model/report-slice';
// import { reportMiddleware } from '@/modules/entities/report/model/report-middleware';
import { callingStatisticsReducer } from '@/modules/entities/calling-statistics';
import { callingStatisticsApi } from '@/modules/entities/calling-statistics/model/callingStatisticsService';
import { WSClient } from '@workspace/ws';
import { KPI_SERVICE_API_URL } from '@/modules/shared/config/backend-urls';

import { dealsReportReducer, userReportReducer } from '@/modules/entities/';
import { startStoreListeners } from './listeners/start-store-listeners';
import { timelineReducer } from '@/modules/feature/';


let wsClient: WSClient;

// const socketMiddleware: Middleware = (storeAPI: MiddlewareAPI) => (next: Dispatch<AnyAction>) => (action: AnyAction) => {
//   // Место для обработки действий или взаимодействия с сокетом
//   return next(action);
// };
export const listenerMiddleware = createListenerMiddleware();
// startStoreListeners(listenerMiddleware as ListenerMiddlewareInstance<RootState, AppDispatch, ThunkExtraArgument>);

/** Сокет живёт в том же приложении, что и отчёт по сотруднику, — kpi-report-service. */
export const initWSClient = (userId: number, domain: string) => {
    wsClient = new WSClient(userId, domain, KPI_SERVICE_API_URL);
    return wsClient;
};

export const getWSClient = () => {
    if (!wsClient) throw new Error('WSClient not initialized');
    return wsClient;
};

const rootReducer = combineReducers({
    app: appReducer,

    //april

    department: departmentReducer,
    // [departmentAPI.reducerPath]: departmentAPI.reducer,
    report: reportReducer,
    callingStatistics: callingStatisticsReducer,
    [callingStatisticsApi.reducerPath]: callingStatisticsApi.reducer,

    // feature
    timelineReducer,

    dealsReport: dealsReportReducer,
    userReport: userReportReducer,
});

export const setupStore = () => {
    return configureStore({
        reducer: rootReducer,
        middleware: getDefaultMiddleware =>
            getDefaultMiddleware({
                thunk: {
                    extraArgument: { getWSClient },
                },
            }).prepend(listenerMiddleware.middleware)
                // .concat(portalAPI.middleware)
                // .concat(infoblockAPI.middleware)
                .concat(callingStatisticsApi.middleware),
        // .concat(reportMiddleware)
    });
};

//listeners
// portalListener();

// Тип для extraArgument
export type ThunkExtraArgument = {
    getWSClient: typeof getWSClient;
};

// Тип для thunk
export type AppThunk<ReturnType = void> = ThunkAction<
    ReturnType,
    RootState,
    ThunkExtraArgument,
    Action<string>
>;

export type RootState = ReturnType<typeof rootReducer>;
export type AppStore = ReturnType<typeof setupStore>;
export type AppDispatch = AppStore['dispatch'];
export type AppGetState = AppStore['getState'];


export const store = setupStore();
startStoreListeners(listenerMiddleware as ListenerMiddlewareInstance<RootState, AppDispatch, ThunkExtraArgument>);

//@ts-ignore
// window.eventStore = store;
