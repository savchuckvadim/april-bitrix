import {
    Action,
    combineReducers,
    configureStore,
    createListenerMiddleware,
    Middleware,
    ThunkAction,
} from '@reduxjs/toolkit';

import { WSClient } from '@workspace/ws';
// Прямой путь до слайса. Через барель '../' здесь был цикл: барель исполнял
// этот модуль как side-effect, стор читал из него appReducer обратно — и на
// холодной загрузке падало `Cannot read properties of undefined`.
import { appReducer } from './slice/AppSlice';
import { errorHandler } from '../lib/error-handler';

// processes / entities / shared / april reducers (features добавляются по фазам миграции)
import { eventReducer } from '@/modules/processes/event/model/EventSlice';
import { flowStatusReducer } from '@/modules/processes/event/model/FlowStatusSlice';
import { outboxReducer } from '@/modules/processes/event-outbox/model/OutboxSlice';
import { eventTaskReducer } from '@/modules/entities/EventTask';
import { eventCompanyReducer } from '@/modules/entities/EventCompany';
import { eventContactReducer } from '@/modules/entities/EventContact';
import { eventReportReducer } from '@/modules/entities/EventReport';
import {
    eventPlanReducer,
    planScheduleReducer,
} from '@/modules/entities/EventPlan';
import { eventPresentationReducer } from '@/modules/entities/EventPresentation';
import { eventSaleReducer } from '@/modules/entities/EventSale';
import { eventPostFailReducer } from '@/modules/entities/EVPostFail';
import { eventLeadReducer } from '@/modules/entities/EVLid';
import { eventHistoryReducer } from '@/modules/entities/EVHistory';
import { eventCallingRecordReducer } from '@/modules/entities/EventCallingRecord';
// Прямой путь: барель слайса тянет thunk с транспортом, стору нужен только редьюсер.
import { questionnaireCatalogReducer } from '@/modules/entities/Questionnaire/model/QuestionnaireCatalogSlice';
import { badgeCatalogReducer } from '@/modules/entities/BadgeCatalog/model/BadgeCatalogSlice';
// Прямой путь, как у AppSlice: барель RelatedCrm тянет UI и в store не годится.
import { bitrixUserReducer } from '@/modules/entities/BitrixUser/model/BitrixUserSlice';
import { purchaseSignalsReducer } from '@/modules/features/PurchaseSignals/model/PurchaseSignalsSlice';
// Прямой путь: барель XvostFields экспортирует карточку (UI).
import { xvostFieldsReducer } from '@/modules/features/XvostFields/model/XvostFieldsSlice';
import { callChecklistReducer } from '@/modules/features/CallChecklist/model/CallChecklistSlice';
import { stagePredictReducer } from '@/modules/features/StagePredict/model/StagePredictSlice';
import { taskDealsReducer } from '@/modules/entities/RelatedCrm/model/TaskDealsSlice';
import { relatedCrmReducer } from '@/modules/entities/RelatedCrm/model/RelatedCrmSlice';
import { departmentReducer } from '@/modules/features/Departament';
// Прямой путь в слайс: барель фичи тянет UI и листенер.
import { headModeReducer } from '@/modules/features/HeadMode/model/HeadModeSlice';
import { impersonationReducer } from '@/modules/features/Impersonation/model/ImpersonationSlice';
import { noCallReducer } from '@/modules/features/NoCall';
import { returnToTmcReducer } from '@/modules/features/ReturnToTMC';
import { afterPresentationReducer } from '@/modules/features/AfterPresentation';
import {
    duplicatesReducer,
    mergeCardsReducer,
} from '@/modules/features/Duplicates';
import { clientWorkReducer } from '@/modules/features/ClientWork';
import { innReducer } from '@/modules/features/Inn';
import { clientTypeReducer } from '@/modules/features/ClientType/model/ClientTypeSlice';
import { clientSignalsReducer } from '@/modules/features/ClientSignals';
import { leadMarksReducer } from '@/modules/features/LeadMarks';
// Прямой путь: барель LeadRequestCard тянет UI (см. комментарий к AppSlice).
import { leadRequestReducer } from '@/modules/features/LeadRequestCard/model/LeadRequestSlice';
// Прямой путь по той же причине: барель фичи тянет UI-диалог.
import { presentationLeadLinkReducer } from '@/modules/features/PresentationLeadLink/model/PresentationLeadLinkSlice';
import { clientTakeoverReducer } from '@/modules/features/ClientTakeover/model/ClientTakeoverSlice';
import { taskLeadLinksReducer } from '@/modules/features/TaskLeadLinks/model/TaskLeadLinksSlice';
// Прямой путь: барель фичи тянет UI блока «Признаки».
import { eventTagsReducer } from '@/modules/features/EventTags/model/EventTagsSlice';
import { saleSourceReducer } from '@/modules/features/SaleSource/model/SaleSourceSlice';
import { eventItemReducer } from '@/modules/widgets/EventItem/model/EventItemSlice';
import { quickOutcomeReducer } from '@/modules/widgets/QuickOutcome/model/QuickOutcomeSlice';
import { preloaderReducer } from '@/modules/shared/Preloader';
import { portalAPI, portalReducer } from '@workspace/pbx';
import { startStoreListeners } from './listeners/start-store-listeners';
import { installEventDebug } from '../lib/diagnostics/install-event-debug';
// Прямой путь: барель shared/metrics тянет и врезки, а тут нужна подписка.
import { installMetricsFlushHooks } from '@/modules/shared/metrics/lib/metrics-client';
import { startBitrixDirectMetrics } from '@/modules/shared/metrics/lib/bitrix-direct-metrics';

export const listenerMiddleware = createListenerMiddleware();

/**
 * Типизированная подписка на экшены: в каждом effect'е `listenerApi.getState()`
 * это RootState, `dispatch` — AppDispatch (умеет thunk'и), `extra` — ThunkExtraArgument.
 * Сам listenerMiddleware остаётся нетипизированным намеренно: иначе типы
 * store → middleware → store замкнутся в цикл.
 */
export const startAppListening = listenerMiddleware.startListening.withTypes<
    RootState,
    AppDispatch,
    ThunkExtraArgument
>();

export type AppStartListening = typeof startAppListening;

let wsClient: WSClient;

// Middleware для обработки ошибок
const errorMiddleware: Middleware = storeAPI => next => action => {
    try {
        return next(action);
    } catch (error) {
        console.error('Redux Error:', error);
        errorHandler.handleAsyncError(error);
        return next(action);
    }
};

/**
 * WS живёт на бэке event-sales (socket.io в том же приложении, что и API) —
 * хост совпадает с базой `@workspace/nest-event-sales-api`: та же переменная
 * окружения, что и у api-provider (правило «одна переменная на сервис»).
 * Без неё — дев-дефолт пакета. Дефолтный хост монолита из @workspace/ws сюда
 * не годится: события flow (`zpr-flow:done` и др.) шлёт именно event-sales.
 */
const resolveWsHost = () =>
    process.env.NEXT_PUBLIC_EVENT_SALES_API_URL || 'http://localhost:3005/';

export const initWSClient = (userId: number, domain: string) => {
    wsClient = new WSClient(userId, domain, resolveWsHost());
    return wsClient;
};

export const getWSClient = () => {
    if (!wsClient) throw new Error('WSClient not initialized');
    return wsClient;
};

const rootReducer = combineReducers({
    app: appReducer,
    preloader: preloaderReducer,

    // processes (роутинг — нативный Next, слайсов роутера нет)
    event: eventReducer,
    flowStatus: flowStatusReducer,
    // Зеркало outbox: счётчик недоставленных конвертов + стадия отправки.
    outbox: outboxReducer,

    // widgets
    eventItemMenu: eventItemReducer,
    // Быстрый итог «Продажа» / «Отказ» (кнопки рядом с «создать»).
    quickOutcome: quickOutcomeReducer,

    // entities
    eventTask: eventTaskReducer,
    company: eventCompanyReducer,
    contact: eventContactReducer,
    eventReport: eventReportReducer,
    eventPlan: eventPlanReducer,
    planSchedule: planScheduleReducer,
    eventPresentation: eventPresentationReducer,
    eventSale: eventSaleReducer,
    eventPostFail: eventPostFailReducer,
    eventLead: eventLeadReducer,
    eventHistory: eventHistoryReducer,
    eventCallingRecord: eventCallingRecordReducer,
    // Каталог анкет портала. В reload-reset НЕ входит: состав анкет
    // перезагрузкой карточки не меняется, а сброс дал бы окно без вопросов.
    questionnaireCatalog: questionnaireCatalogReducer,
    // Бейджики комментария и названия события — набор портала с бэка.
    badgeCatalog: badgeCatalogReducer,
    taskDeals: taskDealsReducer,
    relatedCrm: relatedCrmReducer,
    bitrixUser: bitrixUserReducer,

    // features
    department: departmentReducer,
    // Режим руководителя. В reload-reset НЕ входит: состав подчинённых
    // перезагрузкой карточки не меняется.
    headMode: headModeReducer,
    // «Работать как» (суперпользователь April). В reload-reset НЕ входит:
    // бут перезапускается именно для того, чтобы подхватить сотрудника.
    impersonation: impersonationReducer,
    noCall: noCallReducer,
    returnToTmc: returnToTmcReducer,
    afterPresentation: afterPresentationReducer,
    duplicates: duplicatesReducer,
    duplicatesMerge: mergeCardsReducer,
    clientWork: clientWorkReducer,
    inn: innReducer,
    clientType: clientTypeReducer,
    clientSignals: clientSignalsReducer,
    leadMarks: leadMarksReducer,
    leadRequest: leadRequestReducer,
    presentationLeadLink: presentationLeadLinkReducer,
    clientTakeover: clientTakeoverReducer,
    taskLeadLinks: taskLeadLinksReducer,
    eventTags: eventTagsReducer,
    saleSource: saleSourceReducer,
    purchaseSignals: purchaseSignalsReducer,
    xvostFields: xvostFieldsReducer,
    callChecklist: callChecklistReducer,
    stagePredict: stagePredictReducer,

    // april
    portal: portalReducer,
    [portalAPI.reducerPath]: portalAPI.reducer,
});

export const setupStore = () => {
    return configureStore({
        reducer: rootReducer,
        middleware: getDefaultMiddleware =>
            getDefaultMiddleware({
                thunk: {
                    extraArgument: { getWSClient },
                },
            })
                .prepend(listenerMiddleware.middleware)
                .concat(errorMiddleware)
                .concat(portalAPI.middleware),
    });
};

// Побочные реакции (X случилось → сделать Y) регистрируются здесь,
// а не диспатчатся из вложенных thunk'ов.
startStoreListeners(startAppListening);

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

// Отладочные точки входа во фрейме: window.eventStore + window.eventDebug().
installEventDebug(store);

// Сессионная подписка сборщика метрик: во фрейме Битрикса вкладку не
// закрывают, её ПРЯЧУТ (менеджер ушёл в другой раздел портала), и без этой
// подписки последняя пачка — в том числе фазы первой загрузки — не уехала бы
// вовсе. Идемпотентно и вне браузера — no-op (см. installMetricsFlushHooks).
installMetricsFlushHooks();

// Прямые вызовы Битрикса из браузера — счётчиком по исходу: видно, упирается
// ли офис в лимит по своему внешнему IP (см. bitrix-direct-metrics).
startBitrixDirectMetrics(() => store.getState().app.domain);
