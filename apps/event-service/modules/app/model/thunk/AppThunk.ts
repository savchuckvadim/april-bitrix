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
import { bootBitrix } from '../../lib/boot/boot-bitrix';
import { getDisplayMode } from '../../lib/placement/display-mode';
import { getOpenedEntities } from '../../lib/placement/opened-entities';
import { APP_ERROR } from '../../types/app/app-type';
import { appActions } from '../slice/AppSlice';

const loadApp =
    () =>
    async (dispatch: AppDispatch): Promise<void> => {
        const { domain, user, placement, isDetailTab } = await bootBitrix();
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
                    mode: getDisplayMode(entities.placement.placement),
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

        dispatch(appActions.setInitializedSuccess());
    };

export const initial =
    () => async (dispatch: AppDispatch, getState: AppGetState) => {
        const { isLoading, initialized } = getState().app;
        if (isLoading || initialized) return;

        dispatch(appActions.isLoading({ status: true }));
        try {
            await dispatch(loadApp());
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
