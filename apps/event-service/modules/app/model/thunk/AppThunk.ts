import type { AppDispatch, AppGetState } from '../store';
import { Bitrix } from '@workspace/bitrix';
import { portalAPI } from '@workspace/pbx';
import { getSavedComment } from '@/modules/entities/EventReport/model/EventReportThunk';
import {
    loadCompanyTasks,
    loadTaskGroups,
    openTask,
} from '@/modules/entities/EventServiceTask/model/EventServiceTaskThunk';
import { getDepartment } from '@/modules/features/Departament';
import { eventActions } from '@/modules/processes/event/model/EventSlice';
import { ROUTE_EVENT } from '@/modules/processes/routes/types/router-type';
import { EventItemResultType } from '@/modules/widgets/EventItem/model/EventItemSlice';
import { getResultMenu } from '@/modules/widgets/EventItem/model/EventItemThunk';
import { bootBitrix } from '../../lib/boot/boot-bitrix';
import { getDisplayMode } from '../../lib/placement/display-mode';
import { getOpenedEntities } from '../../lib/placement/opened-entities';
import { APP_ERROR } from '../../types/app/app-type';
import { appActions } from '../slice/AppSlice';

interface InitialOptions {
    /** Сразу открыть новую форму, даже если у клиента есть задачи. */
    withNewEvent?: boolean;
}

const loadApp =
    ({ withNewEvent }: InitialOptions) =>
    async (dispatch: AppDispatch): Promise<void> => {
        const session = await bootBitrix();
        if (!session) {
            dispatch(appActions.setInitializedError(APP_ERROR.BITRIX));
            return;
        }
        const { domain, user, placement, isDetailTab } = session;
        if (!user) {
            dispatch(appActions.setInitializedError(APP_ERROR.USER));
            return;
        }

        // Без групп не понять, какие задачи запрашивать и что из них сигнал.
        const [entities] = await Promise.all([
            getOpenedEntities(Bitrix.getService(), placement),
            dispatch(loadTaskGroups(domain)),
        ]);
        if (!entities) {
            dispatch(appActions.setInitializedError(APP_ERROR.COMPANY));
            return;
        }

        dispatch(
            appActions.setAppData({
                domain,
                user,
                ...entities,
                display: {
                    // По настоящему месту: в `entities` задача, сделка и
                    // звонок уже заменены компанией — так ждёт отчёт.
                    mode: getDisplayMode(placement.placement ?? ''),
                    isDetailTab,
                },
            }),
        );

        dispatch(getDepartment(domain, user));
        dispatch(portalAPI.endpoints.fetchPortal.initiate({ domain }));

        await Promise.all([
            dispatch(getSavedComment()),
            entities.task
                ? dispatch(openTask(entities.task))
                : dispatch(
                      loadCompanyTasks(
                          Number(entities.placement.options.ID),
                          Number(user.ID),
                      ),
                  ),
        ]);

        if (withNewEvent) {
            dispatch(getResultMenu(EventItemResultType.NEW, null));
        }
        dispatch(appActions.setInitializedSuccess());
    };

export const initial =
    (options: InitialOptions = {}) =>
    async (dispatch: AppDispatch, getState: AppGetState) => {
        const { isLoading, initialized } = getState().app;
        if (isLoading || initialized) return;

        dispatch(appActions.isLoading({ status: true }));
        try {
            await dispatch(loadApp(options));
        } catch (error) {
            console.error('Приложение не запустилось', error);
            dispatch(appActions.setInitializedError(APP_ERROR.UNKNOWN));
        } finally {
            dispatch(appActions.isLoading({ status: false }));
        }
    };

/** Перечитать задачи и данные клиента; `useApp` сам запустит `initial()`. */
export const reloadApp = () => (dispatch: AppDispatch) => {
    dispatch(eventActions.setCurrentPage({ page: ROUTE_EVENT.LIST }));
    dispatch(appActions.reload());
};

/** «+ создать» после отправки: новая форма по той же компании. */
export const createNextEvent = () => (dispatch: AppDispatch) => {
    dispatch(reloadApp());
    return dispatch(initial({ withNewEvent: true }));
};
