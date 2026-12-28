import { createSelector } from '@reduxjs/toolkit';
import type { RootState } from '@/modules/app/model/store';
import { EventItemResultType } from '@/modules/widgets/EventItem/model/EventItemSlice';
import { buildClientTypeView } from './client-type-view';

type Row = Record<string, unknown> | null;

/** Вид «Типа клиента» для шапки и выравнивания при открытии. */
export const selectClientTypeView = createSelector(
    [
        (state: RootState) => state.portal.portal,
        (state: RootState) => state.app.bitrix.deal,
        (state: RootState) => state.app.bitrix.company,
        (state: RootState) => state.clientType.saved,
    ],
    (portal, deal, company, saved) =>
        buildClientTypeView({
            dealFields: portal?.bitrixDeal?.bitrixfields,
            companyFields: portal?.company?.bitrixfields,
            deal: (deal ?? null) as unknown as Row,
            company: (company ?? null) as unknown as Row,
            saved,
        }),
);

/**
 * Тип клиента обязателен (настройка портала requireClientType, 10.12.2026)
 * по тем же правилам, что прогноз: только при живой компании и не при
 * недозвоне. Поля «Тип Клиента» на портале нет — требовать нечего: выбрать
 * было бы негде, отправка встала бы намертво.
 */
export const selectIsClientTypeRequired = (state: RootState): boolean => {
    if (!state.app.config.requireClientType) return false;
    if (state.eventItemMenu.type === EventItemResultType.NORESULT) return false;
    if (!state.app.bitrix.company) return false;
    const view = selectClientTypeView(state);
    return view.available && view.options.length > 0;
};

/** Обязательный тип клиента не выбран — отчёт не уйдёт. */
export const selectIsClientTypeMissing = (state: RootState): boolean =>
    selectIsClientTypeRequired(state) && !selectClientTypeView(state).current;
