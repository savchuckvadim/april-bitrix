import { isAnyOf, type ListenerMiddlewareInstance } from '@reduxjs/toolkit';
import type { AppDispatch, RootState } from '../store';
import {
    setupAcademyTermListener,
    setupRowSetSyncListener,
} from '@/modules/entities/row-set';
import { APP_DEP, appActions } from '../AppSlice';
import { startFirstLoadMetricsListener } from './first-load-metrics.listener';
import { initCatalog } from '@/modules/entities/catalog';
import {
    applyDealProvider,
    documentProvidertAC,
    initProviders,
    isPortalSettled,
    readDealProvider,
    writeDeferredDealProvider,
} from '@/modules/entities/provider';
import {
    getComplectVariantPbxSmartEntityId,
    initPortal,
} from '@/modules/entities/portal';
import {
    leaveDealProvider,
    restoreSnapshot,
    selectIsSnapshotSettled,
    snapshotActions,
} from '@/modules/entities/snapshot';
import { bxrqActions, fetchBXRQ } from '@/modules/entities/bx-rq';
import { selectClientTypeOrDefault } from '@/modules/entities/deal';
import { fetchLibraryRights, libraryActions } from '@/modules/entities/library';
import {
    applyRememberedWordTemplate,
    wordTemplateAC,
    wordTemplatePdfPreviewAC,
} from '@/modules/entities/offer-template-word';
import { offerDocumentActions } from '@/modules/entities/offer-document';
// прямыми путями, мимо барреля с UI: слушатели попадают в бандл оболочки
import { setupOfferPdfManagerPrefsListener } from '@/modules/entities/offer-pdf/model/listeners';
import { loadOfferPdfManagerPrefs } from '@/modules/entities/offer-pdf/model/OfferPdfPrefsThunk';
import { offerPdfActions } from '@/modules/entities/offer-pdf/model/OfferPdfSlice';
import { contractDocumentActions } from '@/modules/entities/contract-document';
// прямым путём: слушателям нужны только действия слайса
import { supplyReportActions } from '@/modules/entities/supply-report-document/model/SupplyReportSlice';
// прямым путём: слушателям нужны только действия слайса, thunk и хук сущности в бандл оболочки не входят
import { crmContactActions } from '@/modules/entities/crm-contact/model/CrmContactSlice';
import { fetchAppSettings } from '@/modules/entities/app-settings';
import { zakupkiActions } from '@/modules/entities/zakupki';
import { initServiceOffer, selectIsServiceSmartMode, serviceOfferActions } from '@/modules/entities/service-offer';
// прямым путём: слушателю нужен один thunk
import { rereadNextPeriod } from '@/modules/entities/service-offer/model/PeriodFieldThunk';
import { rowSetActions } from '@/modules/entities/row-set';
import { compositionViewActions } from '@/modules/features/composition-editor/model/CompositionViewSlice';
import { fetchCompositionView } from '@/modules/features/composition-editor/model/CompositionViewThunk';
import { fetchComplectVariants } from '@/modules/entities/complect-variant';
import {
    isClientTypeChange,
    isComplectModeChanged,
    isContractSpecStaleAction,
    isManagerProviderChange,
    isOfferPreviewStale,
} from '../../lib/stale-actions';
import { setupAlertLevelsListener } from './alert-levels.listener';
import { setupClientTypeDetectListener } from './client-type-detect.listener';
import { setupDealAssigneeListener } from './deal-assignee.listener';
import { setupInnSyncListener } from './inn-sync.listener';
import { setupInvoiceOwnerListener } from './invoice-owner.listener';
import { setupInvoicePeekListener } from './invoice-peek.listener';
import { setupProviderTaxListener } from './provider-tax.listener';
import { setupRecipientInnListener } from './recipient-inn.listener';
import { setupSessionResetListener } from './session-reset.listener';
import { setupSupplyReportListeners } from './supply-report.listener';
import { setupVariantListeners } from './variants.listener';
import { setupWordPreviewSignerListener } from './word-preview-signer.listener';

/** Типизированная регистрация: без `as unknown as` на каждом слушателе. */
const typed = (listenerMiddleware: ListenerMiddlewareInstance) =>
    listenerMiddleware.startListening.withTypes<RootState, AppDispatch>();

/**
 * Единая точка регистрации реакций «X случилось → сделать Y»
 * (правило монорепы: listeners вместо вложенных thunk'ов).
 * Порядок: данные приложения → restore слепка → варианты → поставщик → row-set;
 * тип клиента по реквизитам определяется после загрузки реквизитов и портала.
 * Все данные — только с нашего бэка: фикстур в рантайме нет.
 */
export function startStoreListeners(
    listenerMiddleware: ListenerMiddlewareInstance,
) {
    // Замер первой загрузки: только читает действия.
    startFirstLoadMetricsListener(listenerMiddleware);
    setupAppDataListener(listenerMiddleware);
    setupSessionResetListener(listenerMiddleware);
    setupDealAssigneeListener(listenerMiddleware);
    setupSnapshotRestoreListener(listenerMiddleware);
    setupSnapshotAdoptListener(listenerMiddleware);
    setupComplectVariantsListener(listenerMiddleware);
    setupServiceOfferListener(listenerMiddleware);
    setupDepartmentContextListener(listenerMiddleware);
    setupAlertLevelsListener(listenerMiddleware);
    setupDealProviderListener(listenerMiddleware);
    setupProviderChangeListener(listenerMiddleware);
    setupInvoiceOwnerListener(listenerMiddleware);
    setupRqListener(listenerMiddleware);
    setupClientTypeChangeListener(listenerMiddleware);
    setupClientTypeDetectListener(listenerMiddleware);
    setupInnSyncListener(listenerMiddleware);
    setupRecipientInnListener(listenerMiddleware);
    setupTemplateIdListener(listenerMiddleware);
    setupRememberedDocumentListener(listenerMiddleware);
    setupSupplyReportListeners(listenerMiddleware);
    setupOfferPdfManagerPrefsListener(listenerMiddleware);
    setupVariantListeners(listenerMiddleware);
    setupOfferPreviewStaleListener(listenerMiddleware);
    setupWordPreviewSignerListener(listenerMiddleware);
    setupContractStaleListener(listenerMiddleware);
    setupModeStaleListener(listenerMiddleware);
    setupRowSetSyncListener(listenerMiddleware);
    setupProviderTaxListener(listenerMiddleware);
    setupInvoicePeekListener(listenerMiddleware);
    setupAcademyTermListener(listenerMiddleware);
}

/**
 * setAppData (boot завершён: domain/user/dealId известны) →
 * параллельные загрузки: каталог init v2, поставщики, портал.
 * Легаси HTML-КП (базовый шаблон, HTML-шаблоны) со старта не грузится —
 * стек заморожен (решение владельца 24.10), его страницы грузят своё сами.
 */
function setupAppDataListener(listenerMiddleware: ListenerMiddlewareInstance) {
    typed(listenerMiddleware)({
        actionCreator: libraryActions.setRights,
        // признак суперпользователя приходит с правами библиотеки
        effect: (action, listenerApi) => {
            listenerApi.dispatch(appActions.setSuperUser(action.payload.isSuperUser));
        },
    });

    // Сессия портала открыта → каталог стартует сразу: ему нужны только домен и
    // токен. Пользователь, сделка и компания в это время ещё в пути
    // (docs/first-load.tasks.md, шаг 4).
    typed(listenerMiddleware)({
        actionCreator: appActions.portalSessionReady,
        effect: (action, listenerApi) => {
            listenerApi.dispatch(initCatalog({ domain: action.payload.domain }));
        },
    });

    typed(listenerMiddleware)({
        actionCreator: appActions.setAppData,
        effect: (action, listenerApi) => {
            const { domain, deal, user, dealId } = action.payload;
            // ⟳ в той же сделке: слепок заново не читается, на экране остаётся прежняя сборка.
            // Поэтому остаются и её период отдела сервиса, и то, что живёт только в слепке
            const opened = listenerApi.getOriginalState().app;
            const isReload = dealId !== null && opened.dealId === dealId && opened.domain === domain;
            const isNextPeriodKept = isReload && selectIsServiceSmartMode(listenerApi.getState());
            if (isNextPeriodKept) void listenerApi.dispatch(rereadNextPeriod());
            // каталог обычно уже запущен по готовности сессии; здесь — если нет или упал
            const catalogLoading = listenerApi.getState().catalog.loading;
            if (catalogLoading === 'idle' || catalogLoading === 'failed') {
                listenerApi.dispatch(initCatalog({ domain }));
            }
            // Поставщики портала (налог, реквизиты документов)
            void listenerApi.dispatch(initProviders(domain, Number(user.ID)));
            // Портал (pbx): bitrixfields по code — источник UF-id для
            // deal-send (B4, решение владельца: fields/stages только из pbx)
            listenerApi.dispatch(initPortal({ domain, deal }));
            // права в библиотеке заготовок (видимости по роли) — к моменту «В избранное»
            void listenerApi.dispatch(fetchLibraryRights());
            // шапка КП (получатель, счёт) считается от сделки заново
            listenerApi.dispatch(offerDocumentActions.reset());
            // КП: письмо и номер — от сделки, стиль — последний выбор менеджера
            listenerApi.dispatch(offerPdfActions.resetDocument());
            void listenerApi.dispatch(loadOfferPdfManagerPrefs());
            listenerApi.dispatch(contractDocumentActions.reset({ keepDraft: isReload }));
            listenerApi.dispatch(supplyReportActions.reset({ keepDraft: isReload }));
            // контакты сделки и компании читаются заново
            listenerApi.dispatch(crmContactActions.reset());
            listenerApi.dispatch(zakupkiActions.reset());
            if (!isNextPeriodKept) {
                listenerApi.dispatch(isReload ? serviceOfferActions.reloaded() : serviceOfferActions.reset());
            }
            // портальные настройки приложения (swrCache): флаги экранов
            void listenerApi.dispatch(fetchAppSettings(domain));
            // личная настройка: вид наполнения и видимость весов
            const bxUserId = Number(user.ID);
            listenerApi.dispatch(
                compositionViewActions.setOwner(
                    domain && bxUserId > 0 ? { domain, bxUserId } : null,
                ),
            );
            void listenerApi.dispatch(fetchCompositionView());
        },
    });

    // Сделка создана из компании без сделки и прочитана из Битрикса: то, что
    // зависит от сделки, считается заново теми же путями, что и на старте внутри
    // сделки. Портал с новой сделкой даёт отдел, поставщика сделки и варианты
    // комплекта (слушатели на initPortal.fulfilled). Слепок пишет сама отправка;
    // каталог, поставщики, реквизиты и настройки от сделки не зависят. Шапки
    // документов не сбрасываются: пересчитывать в новой сделке нечего, и сброс
    // стёр бы введённое менеджером.
    typed(listenerMiddleware)({
        actionCreator: appActions.setDeal,
        effect: (action, listenerApi) => {
            const { domain } = listenerApi.getState().app;
            listenerApi.dispatch(initPortal({ domain, deal: action.payload }));
        },
    });
}

const isCatalogSettled = (state: RootState): boolean =>
    state.catalog.loading === 'succeeded' || state.catalog.loading === 'failed';

/**
 * Placement дал dealId → восстановление слепка сделки (restoreSnapshot).
 * Запрос слепка уходит сразу, рядом с каталогом: ему нужны только домен и
 * сделка. Раскладка по стейту ждёт каталог (docs/first-load.tasks.md, шаг 1).
 * Однократно (гард по snapshot.status).
 */
function setupSnapshotRestoreListener(
    listenerMiddleware: ListenerMiddlewareInstance,
) {
    typed(listenerMiddleware)({
        actionCreator: appActions.setAppData,
        // эффект ждёт thunk: с его завершением слушатель снимает ожидание каталога
        effect: async (_action, listenerApi) => {
            const state = listenerApi.getState();
            const { dealId, domain } = state.app;
            if (!dealId || !domain) return;
            if (state.snapshot.status !== 'idle') return; // однократность

            // подписка на каталог — до запроса слепка: ответ каталога не проскочит мимо
            const catalogReady = (
                isCatalogSettled(state)
                    ? Promise.resolve(true)
                    : listenerApi.condition((_next, current) =>
                          isCatalogSettled(current),
                      )
            )
                .then(() => listenerApi.getState().catalog.loading === 'succeeded')
                .catch(() => false);

            await listenerApi.dispatch(
                restoreSnapshot({ domain, dealId, catalogReady }),
            );
        },
    });
}

/**
 * Слепок записан, а восстановление не запускалось (сделку создал сам
 * конструктор из компании): сборка в сторе и есть слепок сделки. Без этой
 * отметки вход `/` ждал бы слепка, который никто не запрашивал.
 */
function setupSnapshotAdoptListener(
    listenerMiddleware: ListenerMiddlewareInstance,
) {
    typed(listenerMiddleware)({
        actionCreator: snapshotActions.saveDone,
        effect: (_action, listenerApi) => {
            const { snapshot, app } = listenerApi.getState();
            if (!app.dealId || snapshot.status !== 'idle') return;
            listenerApi.dispatch(snapshotActions.adopted());
        },
    });
}

/**
 * Портал загружен (известно, есть ли смарт вариантов) × сделка есть →
 * варианты КП сделки. Нужны уже на входе: при вариантах менеджер сначала
 * выбирает, с каким работать (docs/routing.md §1). Загруженный список второй раз
 * не читается, отказавший загружает ещё раз и ⟳.
 */
function setupComplectVariantsListener(
    listenerMiddleware: ListenerMiddlewareInstance,
) {
    typed(listenerMiddleware)({
        actionCreator: initPortal.fulfilled,
        effect: (_action, listenerApi) => {
            const state = listenerApi.getState();
            const hasSmart = Boolean(
                getComplectVariantPbxSmartEntityId(state.portal.current),
            );
            if (!state.app.dealId || !hasSmart) return;
            const { status } = state.complectVariant;
            if (status === 'loading' || status === 'ready') return;
            void listenerApi.dispatch(fetchComplectVariants());
        },
    });
}

/**
 * Портал загружен или упал (известен ключ поля `document_provider`), список
 * поставщиков пришёл или слепок сделки назвал своего поставщика → поставщик
 * сделки: поле сделки, затем слепок, сильнее настройки пользователя. Выбор
 * этой сессии они не перебивают (applyDealProvider).
 */
export function setupDealProviderListener(
    listenerMiddleware: ListenerMiddlewareInstance,
) {
    typed(listenerMiddleware)({
        matcher: isAnyOf(
            initPortal.fulfilled,
            initPortal.rejected,
            documentProvidertAC.setFetched,
            snapshotActions.providerRestored,
        ),
        effect: (_action, listenerApi) => {
            listenerApi.dispatch(applyDealProvider());
        },
    });
    // выбор менеджера пришёлся до портала: запись в сделку ждала ключ поля
    typed(listenerMiddleware)({
        matcher: isAnyOf(initPortal.fulfilled, initPortal.rejected),
        effect: (_action, listenerApi) => {
            void listenerApi.dispatch(writeDeferredDealProvider());
        },
    });
}

/**
 * Менеджер сменил поставщика (isManagerProviderChange) → то, что сделано для
 * прежнего. Номера счёта, чей поставщик неизвестен (номер сделки, экрана КП,
 * выданный в сессии), с этого момента — номера прежнего: новому они не
 * подставляются, вернули прежнего — снова годны. Поле сделки `invoice_number`
 * не трогаем, владелец номера и новый поставщик уходят в слепок
 * (leaveDealProvider): номер, взятый после смены, при входе считается номером
 * нового. Готовые договор и отчёт о
 * поставке напечатаны с реквизитами прежнего и устарели. Превью КП устаревает
 * по setCurrent (isOfferPreviewStaleAction), подпись нумератора обновляет
 * invoice-peek.listener.
 *
 * Пометка номера сделки ждёт портал (без него ключ поля неизвестен) и слепок
 * сделки (он может помнить, чей это номер). До портала прежний поставщик взят из
 * настройки пользователя, поэтому номер достаётся тому, кто записан в сделке.
 * Смен за время ожидания может быть несколько, номер достаётся первому из
 * прежних. Сделки нет — нет и её номера, ждать нечего.
 */
export function setupProviderChangeListener(listenerMiddleware: ListenerMiddlewareInstance) {
    typed(listenerMiddleware)({
        predicate: isManagerProviderChange,
        effect: async (action, listenerApi) => {
            listenerApi.dispatch(contractDocumentActions.generateStale());
            listenerApi.dispatch(supplyReportActions.generateStale());
            const previousId = documentProvidertAC.chosen.match(action) ? action.payload.previousId : null;
            if (!previousId) return;
            listenerApi.dispatch(offerDocumentActions.claimInvoiceNumbers(previousId));
            if (!listenerApi.getState().app.dealId) return;

            let ownerId = previousId;
            if (!isPortalSettled(listenerApi.getState())) {
                // состояние на момент прихода портала: следом в поле сделки уйдёт новый выбор (writeDeferredDealProvider)
                const [, withPortal] = await listenerApi.take(isAnyOf(initPortal.fulfilled, initPortal.rejected));
                ownerId = readDealProvider(withPortal)?.id ?? previousId;
            }
            if (!selectIsSnapshotSettled(listenerApi.getState())) {
                await listenerApi.condition((_next, current) => selectIsSnapshotSettled(current));
            }
            void listenerApi.dispatch(leaveDealProvider(ownerId));
        },
    });
}

/**
 * Реквизиты компании: грузятся с нашего бэка, как только известна компания
 * (setAppData). Набор по типу клиента (op_client_type компании из шапки,
 * затем сделки, без него — организация) пересчитывается, когда пришли
 * реквизиты или портал, сменился тип в шапке или восстановился слепок с
 * выбранным реквизитом. Выбор реквизита уходит в слепок (rqId).
 */
function setupRqListener(listenerMiddleware: ListenerMiddlewareInstance) {
    typed(listenerMiddleware)({
        actionCreator: appActions.setAppData,
        effect: (action, listenerApi) => {
            const { domain, company } = action.payload;
            if (!company?.ID) return;
            void listenerApi.dispatch(fetchBXRQ(domain, Number(company.ID)));
        },
    });
    typed(listenerMiddleware)({
        matcher: isAnyOf(
            bxrqActions.setFetched,
            initPortal.fulfilled,
            appActions.patchCompany,
            snapshotActions.restored,
        ),
        effect: (_action, listenerApi) => {
            const state = listenerApi.getState();
            if (!state.bxrq.rqs) return;
            listenerApi.dispatch(
                bxrqActions.setCurrentRqItems({
                    clientType: selectClientTypeOrDefault(state),
                    currentRqId: state.snapshot.rqId ?? undefined,
                }),
            );
        },
    });
    typed(listenerMiddleware)({
        matcher: isAnyOf(
            bxrqActions.setCurrentRqItems,
            bxrqActions.setCurrentItem,
            bxrqActions.saveBaseCreating,
        ),
        effect: (_action, listenerApi) => {
            const state = listenerApi.getState();
            const id = state.bxrq.current.item?.bx_id ?? 0;
            const next = id > 0 ? id : null;
            if (next !== state.snapshot.rqId) {
                listenerApi.dispatch(snapshotActions.setRqId(next));
            }
        },
    });
}

/**
 * Тип клиента сменился (isClientTypeChange) → готовые договор и отчёт о
 * поставке устарели: они напечатаны для прежнего типа. Тот же сброс, что при
 * смене поставщика менеджером (setupProviderChangeListener). Форма договора
 * тоже: строки спецификации и поле срока бэк отбирает по типу клиента.
 */
export function setupClientTypeChangeListener(listenerMiddleware: ListenerMiddlewareInstance) {
    typed(listenerMiddleware)({
        predicate: isClientTypeChange,
        effect: (_action, listenerApi) => {
            listenerApi.dispatch(contractDocumentActions.formStale());
            listenerApi.dispatch(contractDocumentActions.generateStale());
            listenerApi.dispatch(supplyReportActions.generateStale());
        },
    });
}

/**
 * Выбор текущего Word-шаблона → templateId слепка: слепок сделки и заготовки
 * библиотеки запоминают, каким шаблоном печатать КП (6.6).
 */
function setupTemplateIdListener(listenerMiddleware: ListenerMiddlewareInstance) {
    typed(listenerMiddleware)({
        actionCreator: wordTemplateAC.setCurrentTemplate,
        effect: (action, listenerApi) => {
            const id = action.payload ? Number(action.payload.id) : null;
            listenerApi.dispatch(
                snapshotActions.setTemplateId(Number.isFinite(id) && id ? id : null),
            );
        },
    });
}

/**
 * Слепок восстановлен (сделка, вариант, заготовка из избранного) → документ
 * печатается так же, как в нём: формат и стиль КП, Word-шаблон. Word-шаблон
 * при первом входе применяет init, здесь — когда список уже загружен.
 */
function setupRememberedDocumentListener(listenerMiddleware: ListenerMiddlewareInstance) {
    typed(listenerMiddleware)({
        actionCreator: snapshotActions.restored,
        effect: (action, listenerApi) => {
            const { pdf } = action.payload;
            if (pdf) listenerApi.dispatch(offerPdfActions.applySnapshot(pdf));
            void listenerApi.dispatch(applyRememberedWordTemplate());
        },
    });
}

/**
 * Шапка КП, поставщик, сборка или Word-шаблон изменились после готового
 * PDF-превью → пометить превью устаревшим. Что считается правкой — в
 * isOfferPreviewStale (смена одного режима вариантов превью не трогает).
 * Само превью не перезапрашиваем: генерация дорогая, менеджер обновляет
 * кнопкой, когда закончил правки.
 */
function setupOfferPreviewStaleListener(listenerMiddleware: ListenerMiddlewareInstance) {
    typed(listenerMiddleware)({
        predicate: isOfferPreviewStale,
        effect: (_action, listenerApi) => {
            const preview = listenerApi.getState().wordTemplatePdfPreview;
            if (preview.previewPhase !== 'ready' || preview.needUpdate) return;
            listenerApi.dispatch(wordTemplatePdfPreviewAC.setNeedUpdate(true));
        },
    });
}

/**
 * Сборка изменилась после запрошенной спецификации договора → пометить её
 * устаревшей (список действий — в isContractSpecStaleAction, там же раскладка
 * слепка). Открытый экран договора перечитает её сам. Отчёт о поставке берёт
 * состав и суммы оттуда; перезапрашивать на каждый вход нельзя — сотрёт ручные
 * правки менеджера в спецификации.
 */
function setupContractStaleListener(listenerMiddleware: ListenerMiddlewareInstance) {
    typed(listenerMiddleware)({
        matcher: isContractSpecStaleAction,
        effect: (_action, listenerApi) => {
            listenerApi.dispatch(contractDocumentActions.formStale());
        },
    });
}

/**
 * Режим вариантов сменился (экран договора или отчёта о поставке) → готовые
 * результаты договора и отчёта устарели: участники теперь другие. Результат
 * сбрасывается, чтобы «Сформировано» и прежняя ошибка не относились к новому
 * составу.
 */
function setupModeStaleListener(listenerMiddleware: ListenerMiddlewareInstance) {
    typed(listenerMiddleware)({
        predicate: (_action, current, previous) => isComplectModeChanged(current, previous),
        effect: (_action, listenerApi) => {
            listenerApi.dispatch(contractDocumentActions.generateStale());
            listenerApi.dispatch(supplyReportActions.generateStale());
        },
    });
}

/**
 * Отдел известен → контекст сборки: сервисному отделу доступен средний пакет
 * LT-other (вес 4), строки сетов пересобираются по этому признаку.
 */
function setupDepartmentContextListener(listenerMiddleware: ListenerMiddlewareInstance) {
    typed(listenerMiddleware)({
        actionCreator: appActions.setDepartment,
        effect: (action, listenerApi) => {
            listenerApi.dispatch(
                rowSetActions.setContext({ serviceDepartment: action.payload === APP_DEP.SERVICE }),
            );
        },
    });
}

/**
 * Портал загружен (известен отдел и смарт service_offer) × сделка есть →
 * слепки периодов сервисного отдела. Не сервисный отдел — thunk сам выходит.
 */
function setupServiceOfferListener(listenerMiddleware: ListenerMiddlewareInstance) {
    typed(listenerMiddleware)({
        actionCreator: initPortal.fulfilled,
        effect: (_action, listenerApi) => {
            void listenerApi.dispatch(initServiceOffer());
        },
    });
}
