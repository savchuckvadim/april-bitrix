import { isAnyOf, ListenerMiddlewareInstance } from '@reduxjs/toolkit';
import { appActions } from '@/modules/app/model/AppSlice';
import type { AppDispatch, RootState, ThunkExtraArgument } from '@/modules/app/model/store';
import { isReportChainAllowed } from '@/modules/app/lib/layout/app-layout-kind';
import { getDepartmentStructure } from '@/modules/entities/department';
import { departmentActions } from '@/modules/entities/department/model/department-slice';
import { startSavedFilterRequest } from '../saved-filter-request';

/**
 * Приложение инициализировано (setAppData) → грузим структуру отделов.
 *
 * Как только структура пошла грузиться (вход, «Смотреть как…» и выход из
 * него), рядом уходит запрос сохранённого фильтра того же пользователя:
 * применит его loadSavedFilter, когда структура придёт. Раньше запрос
 * фильтра ждал ответа структуры. Вне страниц отчёта («Разборы звонков»)
 * цепочка отложена — заранее фильтр не спрашиваем.
 */
export const startDepartmentAppListener = (
    listener: ListenerMiddlewareInstance<
        RootState,
        AppDispatch,
        ThunkExtraArgument
    >,
) => {
    listener.startListening({
        matcher: isAnyOf(appActions.setAppData),
        effect: async (_action, { dispatch }) => {
            dispatch(getDepartmentStructure());
        },
    });

    listener.startListening({
        actionCreator: departmentActions.setLoading,
        effect: (_action, { getState }) => {
            const { app } = getState();
            const user = app.viewAs.user ?? app.bitrix.user;
            if (!user || !app.domain) return;
            if (!isReportChainAllowed(app.layoutKind)) return;
            startSavedFilterRequest(app.domain, Number(user.ID));
        },
    });
};
