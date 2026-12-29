import {
    Action,
    combineReducers,
    configureStore,
    createListenerMiddleware,
    Middleware,
    ThunkAction,
} from '@reduxjs/toolkit';

// Прямой путь до слайса. Через барель '../' здесь был цикл: барель исполнял
// этот модуль как side-effect, стор читал из него appReducer обратно — и на
// холодной загрузке падало `Cannot read properties of undefined`.
import { appReducer } from './slice/AppSlice';
import { errorHandler } from '../lib/error-handler';

import { eventTaskReducer } from '@/modules/entities/EventTask';
import { eventReducer } from '@/modules/processes/event';
import { eventItemReducer } from '@/modules/widgets/EventItem/model/EventItemSlice';
import { eventReportReducer } from '@/modules/entities/EventReport';
import { eventPlanServiceReducer } from '@/modules/entities/EventPlan';
import { departmentReducer } from '@/modules/features/Departament';
import { eventContactReducer } from '@/modules/entities/EventContact';
import { eventCommunicationReducer } from '@/modules/features/Communication';
import { serviceResultsReducer } from '@/modules/entities/ServiceResults';
import { eventDealReducer } from '@/modules/entities/EventDeal/model/EventDealSlice';
import { eventServiceTaskReducer } from '@/modules/entities/EventServiceTask/model/EventServiceTaskSlice';
import { portalAPI, portalReducer } from '@workspace/pbx';
import { portalListener } from '@/modules/entities/April/Portal';
import { serviceSignalReducer } from '@/modules/features/ServiceSiganal';

export const listenerMiddleware = createListenerMiddleware();

const errorMiddleware: Middleware = () => next => action => {
    try {
        return next(action);
    } catch (error) {
        console.error('Redux Error:', error);
        errorHandler.handleAsyncError(error);
        return next(action);
    }
};

const rootReducer = combineReducers({
    app: appReducer,

    // processes
    event: eventReducer,

    // widgets
    eventItemMenu: eventItemReducer,

    // entities
    eventTask: eventTaskReducer,
    eventServiceTask: eventServiceTaskReducer,
    eventReport: eventReportReducer,
    eventPlanService: eventPlanServiceReducer,
    eventCommunication: eventCommunicationReducer,
    serviceResults: serviceResultsReducer,
    eventDeal: eventDealReducer,
    contact: eventContactReducer,

    // features
    department: departmentReducer,
    serviceSignal: serviceSignalReducer,

    // april
    portal: portalReducer,
    [portalAPI.reducerPath]: portalAPI.reducer,
});

export const setupStore = () =>
    configureStore({
        reducer: rootReducer,
        middleware: getDefaultMiddleware =>
            getDefaultMiddleware()
                .prepend(listenerMiddleware.middleware)
                .concat(errorMiddleware)
                .concat(portalAPI.middleware),
    });

portalListener();

export type AppThunk<ReturnType = void> = ThunkAction<
    ReturnType,
    RootState,
    unknown,
    Action<string>
>;

export type RootState = ReturnType<typeof rootReducer>;
export type AppStore = ReturnType<typeof setupStore>;
export type AppDispatch = AppStore['dispatch'];
export type AppGetState = AppStore['getState'];

export const store = setupStore();
