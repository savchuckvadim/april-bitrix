import { Bitrix } from '@workspace/bitrix';
import { buildEnumFieldPatch } from '@workspace/pbx';
import type { AppThunk } from '@/modules/app/model/store';
import { appActions } from '@/modules/app/model/AppSlice';
import { syncCurrentInn } from '@/modules/entities/client-inn';
import {
    CLIENT_CHOICE_CODE,
    type ClientChoiceField,
} from '../lib/client-card-fields';

/**
 * Поле-список компании по pbx-коду — запись в компанию Битрикса. Оптимистично:
 * экран меняется сразу, при ошибке — откат. Возвращает, записалось ли значение.
 *
 * Тип клиента переключает текущий реквизит, а с ним и текущий ИНН: после
 * записи типа ИНН нового реквизита выравнивается в сделке и компании (пул
 * пополняется). Автоопределение типа при загрузке выравнивание отключает
 * (параметр syncInn равен false): открытие сделки ничего не пишет.
 */
export const updateCompanyChoice =
    (
        code: string,
        itemCode: string,
        options: { syncInn?: boolean } = {},
    ): AppThunk<Promise<boolean>> =>
    async (dispatch, getState) => {
        const state = getState();
        const company = state.app.bitrix.company;
        const patch = buildEnumFieldPatch(
            state.portal.current?.company?.bitrixfields,
            code,
            itemCode,
        );
        if (!company || !patch) return false;

        // интерфейс компании не индексируется — разворачиваем в запись
        const raw: Record<string, unknown> = { ...company };
        const previous = Object.fromEntries(
            Object.keys(patch).map(key => [key, raw[key]]),
        );
        dispatch(appActions.patchCompany(patch));
        try {
            await Bitrix.getService().company.update(company.ID, patch);
            if (
                code === CLIENT_CHOICE_CODE.clientType &&
                options.syncInn !== false
            ) {
                void dispatch(syncCurrentInn());
            }
            return true;
        } catch (error) {
            console.error('client-card: поле компании не записано', error);
            dispatch(appActions.patchCompany(previous));
            return false;
        }
    };

/** Прогноз, статус или тип клиента из шапки (как в «Звонках»). */
export const updateClientChoice = (
    field: ClientChoiceField,
    itemCode: string,
    options: { syncInn?: boolean } = {},
): AppThunk<Promise<boolean>> =>
    updateCompanyChoice(CLIENT_CHOICE_CODE[field], itemCode, options);
