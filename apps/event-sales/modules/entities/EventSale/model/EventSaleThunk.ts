import type { AppDispatch, AppGetState } from '@/modules/app/model/store';
import { BXDeal } from '@workspace/bx';
import { TESTING_DOMAIN, TESTING_USER } from '@/modules/app/consts/app-global';
import { EventTask } from '@/modules/entities/EventTask/types/event-task-type';
import { eventSaleActions } from './EventSaleSlice';
import { EventSaleHelper } from '../lib/api/event-sale-helper';
import { flattenBatchResults } from '@workspace/bitrix';
import { runExclusiveBatch } from '@/modules/app/lib/utills/bitrix-batch-queue';
import { getHistoryListRef } from '@/modules/entities/EVHistory/lib/history-list';
import { getPresentationCategoryId } from '../lib/presentation-deals';
import {
    buildPresentationHistoryParams,
    parsePresentationRecords,
    presentationHistoryBinding,
} from '../lib/presentation-records';
import { BACKEND_SUPPORT_READY } from '@/modules/app/consts/backend-support.const';

/** Что показываем в селекте презентаций: название, стадия, дата, сумма. */
const PRES_DEAL_SELECT = [
    'ID',
    'TITLE',
    'STAGE_ID',
    'CATEGORY_ID',
    'OPPORTUNITY',
    'CLOSED',
    'DATE_CREATE',
];

const eventSaleHelper = new EventSaleHelper();

/**
 * Сбор презентационных сделок для связи с продажей.
 * Есть задачи → по первым 10 задачам `deals`; нет задач → `new-task/init`.
 * Вызывается listener'ом на eventTaskActions.setFetchedTasks (store-listeners).
 */
export const getInitSale =
    (actionTasks: Array<EventTask> | null) =>
    async (dispatch: AppDispatch, getState: AppGetState) => {
        const state = getState();
        const app = state.app;
        const tasks = actionTasks ?? state.eventTask.tasks;

        // Эндпоинты deals/new-task/init на бэке — заглушки: до 10 пустых
        // запросов на старт, а пустой ответ помечал presDeals «загруженными»
        // и гасил настоящий fetchPresentationDeals. Пока бэк не готов —
        // не ходим вовсе (см. backend-support.const).
        if (!BACKEND_SUPPORT_READY.companyDeals) return;

        if (state.eventSale.isLoading) return;
        dispatch(eventSaleActions.setIsLoading({ status: true }));

        try {
            const domain = app.domain || TESTING_DOMAIN;
            const currentCompany = app.bitrix.company;
            const userId = Number(app.bitrix.user?.ID || TESTING_USER.ID);
            let saleTaskDeals: BXDeal[] = [];

            if (tasks?.length) {
                // параллельно по первым 10 задачам (legacy делал последовательно)
                const responses = await Promise.all(
                    tasks.slice(0, 10).map(currentTask =>
                        eventSaleHelper
                            .getCompanyDeals({
                                domain,
                                currentTask: currentTask as unknown as Record<
                                    string,
                                    unknown
                                >,
                            })
                            .catch(() => null),
                    ),
                );
                for (const response of responses) {
                    if (response?.allPresentationDeals?.length) {
                        saleTaskDeals =
                            response.allPresentationDeals as unknown as BXDeal[];
                    }
                }
            } else {
                const response = await eventSaleHelper.initNewTask({
                    userId,
                    domain,
                    company: currentCompany as unknown as Record<
                        string,
                        unknown
                    > | null,
                    // Реальный контекст, не хардкод: по сделке без компании
                    // бэк должен знать, что мы в deal, а не в company.
                    from: app.bitrix.from ?? 'company',
                    baseDealId: null,
                });
                if (response?.deals?.allPresentationDeals) {
                    saleTaskDeals = response.deals
                        .allPresentationDeals as unknown as BXDeal[];
                }
            }

            dispatch(
                eventSaleActions.setPortalSale({ presDeals: saleTaskDeals }),
            );
        } catch (error) {
            console.error('getInitSale error', error);
        } finally {
            dispatch(eventSaleActions.setIsLoading({ status: false }));
        }
    };

/** Ключи команд пачки «сделки + записи презентаций». */
const PRES_DEALS_CMD = 'sale_pres_deals';
const PRES_RECORDS_CMD = 'sale_pres_records';

export interface FetchPresentationDealsOptions {
    /**
     * Прочитать и записи «Презентация состоялась» клиента (их признаки —
     * предвыбор источников продажи). Нужно, только если в каталоге есть
     * источник с двумя ролями: «чистый» источник на презентации не лежит.
     */
    withPresentationTags?: boolean;
}

/**
 * Презентационные сделки клиента для связи с продажей — прямо из портала.
 *
 * Продажу присоединяют к СОСТОЯВШЕЙСЯ презентации, то есть чаще всего к уже
 * закрытой сделке: список «только открытые» здесь бесполезен, и менеджер
 * видел «презентационных сделок нет» при десятке проведённых. Бэковый
 * эндпоинт event-support/deals — до сих пор заглушка (отдаёт null), поэтому
 * спрашиваем портал сами: воронка презентаций из слепка, клиент — компания
 * встройки, закрытые НЕ отсекаем.
 *
 * Той же пачкой (21.12.2026) — одна команда к «ОП История»: записи
 * «Презентация состоялась» клиента с признаками, для предвыбора источников
 * продажи. Лишнего HTTP нет; упала команда истории — предвыбора просто нет,
 * сделки презентаций это не задевает.
 */
export const fetchPresentationDeals =
    (options: FetchPresentationDealsOptions = {}) =>
    async (dispatch: AppDispatch, getState: AppGetState) => {
        const state = getState();
        const sale = state.eventSale;
        if (sale.isPresFetching) return;

        const companyId = Number(state.app.bitrix.company?.ID) || null;
        const categoryId = getPresentationCategoryId(
            state.portal.portal?.bitrixDeal?.categories,
        );
        const withDeals =
            !sale.presDeals.isItemsFetched &&
            companyId !== null &&
            categoryId !== null;

        const historyRef = getHistoryListRef(state.portal.portal);
        const historyParams =
            // Не читали или чтение упало — читаем (упавшее — повторяем при
            // следующем открытии продажи); прочитанное и идущее — нет.
            options.withPresentationTags &&
            (sale.presRecords.status === 'idle' ||
                sale.presRecords.status === 'error')
                ? buildPresentationHistoryParams(
                      historyRef,
                      presentationHistoryBinding({
                          companyId,
                          dealId: Number(state.app.bitrix.deal?.ID) || null,
                      }),
                  )
                : null;

        if (!withDeals && !historyParams) return;

        dispatch(eventSaleActions.setPresFetching({ status: true }));
        if (historyParams) {
            dispatch(
                eventSaleActions.setPresRecords({ items: [], status: 'loading' }),
            );
        }
        try {
            // Через общую очередь: наполнять общий cmdBatch параллельно с
            // историей или контактами нельзя.
            const raw = await runExclusiveBatch(bitrix => {
                if (withDeals) {
                    bitrix.batch.deal.getList(
                        PRES_DEALS_CMD,
                        {
                            COMPANY_ID: String(companyId),
                            CATEGORY_ID: String(categoryId),
                        } as never,
                        PRES_DEAL_SELECT,
                        { DATE_CREATE: 'DESC' } as never,
                    );
                }
                if (historyParams) {
                    bitrix.batch.listItem.get(PRES_RECORDS_CMD, historyParams);
                }
                return Number(withDeals) + Number(Boolean(historyParams));
            });
            const flat = flattenBatchResults(raw as never);

            if (withDeals) {
                const deals = flat[PRES_DEALS_CMD];
                if (Array.isArray(deals)) {
                    dispatch(
                        eventSaleActions.setPortalSale({
                            presDeals: deals as unknown as BXDeal[],
                        }),
                    );
                } else {
                    console.error('fetchPresentationDeals: deals not read');
                }
            }
            if (historyParams && historyRef) {
                const items = parsePresentationRecords(
                    flat[PRES_RECORDS_CMD],
                    historyRef,
                );
                dispatch(
                    eventSaleActions.setPresRecords(
                        items
                            ? { items, status: 'ready' }
                            : { items: [], status: 'error' },
                    ),
                );
            }
        } catch (error) {
            console.error('fetchPresentationDeals error', error);
            if (historyParams) {
                dispatch(
                    eventSaleActions.setPresRecords({ items: [], status: 'error' }),
                );
            }
        } finally {
            dispatch(eventSaleActions.setPresFetching({ status: false }));
        }
    };
