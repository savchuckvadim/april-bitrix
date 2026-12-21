import type { UnknownAction } from '@reduxjs/toolkit';
import { taskDealsActions } from '@/modules/entities/RelatedCrm/model/TaskDealsSlice';
import { relatedCrmActions } from '@/modules/entities/RelatedCrm/model/RelatedCrmSlice';
import { bitrixUserActions } from '@/modules/entities/BitrixUser/model/BitrixUserSlice';
import { eventContactActions } from '@/modules/entities/EventContact/model/EventContactSlice';
import { eventHistoryActions } from '@/modules/entities/EVHistory/model/EVHistorySlice';
import { eventCallingRecordActions } from '@/modules/entities/EventCallingRecord/model/EventCallingRecordSlice';
import { eventLeadActions } from '@/modules/entities/EVLid/model/EVLeadSlice';
import { eventSaleActions } from '@/modules/entities/EventSale/model/EventSaleSlice';
import { planScheduleActions } from '@/modules/entities/EventPlan/model/PlanScheduleSlice';
import { purchaseSignalsActions } from '@/modules/features/PurchaseSignals/model/PurchaseSignalsSlice';
import { callChecklistActions } from '@/modules/features/CallChecklist/model/CallChecklistSlice';
import { stagePredictActions } from '@/modules/features/StagePredict/model/StagePredictSlice';
import { leadMarksActions } from '@/modules/features/LeadMarks/model/LeadMarksSlice';
import { innActions } from '@/modules/features/Inn/model/InnSlice';
import { clientTypeActions } from '@/modules/features/ClientType/model/ClientTypeSlice';
import { clientSignalsActions } from '@/modules/features/ClientSignals/model/ClientSignalsSlice';
import { leadRequestActions } from '@/modules/features/LeadRequestCard/model/LeadRequestSlice';
import { presentationLeadLinkActions } from '@/modules/features/PresentationLeadLink/model/PresentationLeadLinkSlice';
import { taskLeadLinksActions } from '@/modules/features/TaskLeadLinks/model/TaskLeadLinksSlice';
import { duplicatesActions } from '@/modules/features/Duplicates/model/DuplicatesSlice';
import { clientWorkActions } from '@/modules/features/ClientWork/model/ClientWorkSlice';
import { xvostFieldsActions } from '@/modules/features/XvostFields/model/XvostFieldsSlice';

/**
 * Каталог сбросов на перезагрузку приложения (кнопка ⟳ / reload после
 * отправки отчёта).
 *
 * appActions.reload гасит только app.initialized; всё, что КЭШИРУЕТ данные
 * («уже запрошено», status: 'ready', initialized, карты по id, оверрайды),
 * обязано сброситься здесь — иначе повторный init не перезапросит модуль, и
 * после reload на экране остаются данные прошлой сессии.
 *
 * Перезапрос данных триггерят сами листенеры init-цепочки: setAppData
 * (relatedCrm, дубли, предикт, план), setPortal (контакты, поля компании,
 * опросник) и setFetchedTasks (сделки задач, продажи, счётчики). Ленивые
 * секции (история, записи звонков) перезапрашивают при следующем показе —
 * сброс возвращает их в 'idle', и mount-эффект снова уходит за данными.
 *
 * Портальный КАТАЛОГ АНКЕТ (questionnaireCatalog) сюда НЕ входит, а
 * ОТВЕТЫ на анкеты (callChecklist) входят: состав вопросов портала
 * перезагрузкой карточки не меняется, и сброс каталога означал бы лишний
 * запрос состава на каждое ⟳ плюс окно, в котором вопросы исчезли с
 * экрана. Перечитывание состава решает сам каталог — по смене домена и
 * расхождению хэша (ensureQuestionnaireCatalog).
 *
 * Слайсы формы текущего отчёта (eventReport, eventPlan, eventPresentation,
 * eventPostFail, черновик комментария) сюда НЕ входят намеренно: ручное
 * обновление не должно терять заполняемый отчёт; их чистит cleanEvent после
 * успешной отправки. По той же причине сюда не входит быстрый итог
 * (quickOutcome): это режим той же формы, и сброс оставил бы открытое дело
 * со статусом «Продажа»/«Отказ» без самого окна.
 *
 * Отчёт о презентации (afterPresentation) — тоже часть формы отчёта (стоит
 * на месте комментария) и сюда не входит: reload идёт и после КАЖДОГО
 * отработавшего отчёта (reinitApp в onDone), и сброс стирал отчёт, который
 * менеджер уже заполняет по следующему клиенту. Кэшировать в нём нечего:
 * состав формы встроенный и статичный (загрузка состава с портала удалена),
 * чужие и отправленные ответы гасит привязка к событию (bindToEvent).
 */
export const getReloadResetActions = (): UnknownAction[] => [
    taskDealsActions.reset(),
    relatedCrmActions.reset(),
    bitrixUserActions.reset(),
    purchaseSignalsActions.reset(),
    callChecklistActions.reset(),
    stagePredictActions.reset(),
    leadMarksActions.reset(),
    innActions.reset(),
    clientTypeActions.reset(),
    clientSignalsActions.reset(),
    leadRequestActions.reset(),
    presentationLeadLinkActions.resetForNewEvent(),
    taskLeadLinksActions.reset(),
    duplicatesActions.reset(),
    clientWorkActions.reset(),
    xvostFieldsActions.reset(),
    eventContactActions.reset(),
    eventHistoryActions.reset(),
    eventCallingRecordActions.clean(),
    eventLeadActions.clean(),
    planScheduleActions.reset(),
    // Сделки презентаций и записи для предвыбора источника продажи —
    // кэш чтения; выбранная сделка презентации (часть формы) остаётся.
    eventSaleActions.resetPresentationReads(),
];
