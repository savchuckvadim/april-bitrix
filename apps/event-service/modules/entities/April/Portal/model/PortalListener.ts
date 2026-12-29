import {
    AppDispatch,
    listenerMiddleware,
    RootState,
} from '@/modules/app/model/store';
import { getCompanyContacts } from '@/modules/entities/EventContact/model/EventContactThunk';
import { setInitEventDeal } from '@/modules/entities/EventDeal/model/EventDealThunk';
import { portalActions } from '@workspace/pbx';

const COMPANY_WAIT_MS = 5000;

/** Данные портала пришли — догружаем договор и контакты компании. */
export const portalListener = () =>
    listenerMiddleware.startListening({
        actionCreator: portalActions.setPortal,
        effect: async (action, listenerApi) => {
            const { portal } = action.payload;
            const dispatch = listenerApi.dispatch as AppDispatch;

            const hasCompany = (_action: unknown, state: unknown) =>
                Boolean((state as RootState).app.bitrix.company);
            if (!hasCompany(null, listenerApi.getState())) {
                const arrived = await listenerApi.condition(
                    hasCompany,
                    COMPANY_WAIT_MS,
                );
                if (!arrived) return;
            }

            dispatch(setInitEventDeal(portal));
            dispatch(getCompanyContacts(portal));
        },
    });
