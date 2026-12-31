import { Bitrix, isBitrixAccessDenied } from '@workspace/bitrix';
import { buildEnumFieldPatch } from '@workspace/pbx';
import type { AppThunk } from '@/modules/app/model/store';
import { appActions } from '@/modules/app/model/AppSlice';
import { syncCurrentInn } from '@/modules/entities/client-inn';
import { createWritesInFlight } from '@/modules/shared/lib/writes-in-flight.util';
import {
    CLIENT_CHOICE_CODE,
    type ClientChoiceField,
} from '../lib/client-card-fields';

/** Итог записи в компанию: `denied` — Битрикс отказал сотруднику по правам. */
export type CompanyChoiceOutcome = 'saved' | 'denied' | 'failed';

/** Сколько документ ждёт выбор, который ещё пишется в компанию. */
const CHOICE_WAIT_MS = 15_000;

const choiceWrites = createWritesInFlight(CHOICE_WAIT_MS);

/** Дождаться записей в компанию: после отказа Битрикса на экран возвращается прежнее значение. */
export const settleCompanyChoices = choiceWrites.settle;

/**
 * Поле-список компании по pbx-коду — запись в компанию Битрикса. Оптимистично:
 * экран меняется сразу, при ошибке — откат. Возвращает, чем кончилась запись.
 *
 * Тип клиента переключает текущий реквизит, а с ним и текущий ИНН: после
 * записи типа ИНН нового реквизита выравнивается в сделке и компании (пул
 * пополняется). Автоопределение типа при загрузке выравнивание отключает
 * (параметр syncInn равен false): открытие сделки ничего не пишет.
 */
const writeCompanyChoice =
    (
        code: string,
        itemCode: string,
        options: { syncInn?: boolean },
    ): AppThunk<Promise<CompanyChoiceOutcome>> =>
    async (dispatch, getState) => {
        const state = getState();
        const company = state.app.bitrix.company;
        const patch = buildEnumFieldPatch(
            state.portal.current?.company?.bitrixfields,
            code,
            itemCode,
        );
        if (!company || !patch) return 'failed';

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
            return 'saved';
        } catch (error) {
            console.error('client-card: поле компании не записано', error);
            dispatch(appActions.patchCompany(previous));
            return isBitrixAccessDenied(error) ? 'denied' : 'failed';
        }
    };

/** Выбор в поле-списке компании; пока он пишется, отчёт о поставке ждёт (settleCompanyChoices). */
export const updateCompanyChoice =
    (
        code: string,
        itemCode: string,
        options: { syncInn?: boolean } = {},
    ): AppThunk<Promise<CompanyChoiceOutcome>> =>
    dispatch =>
        choiceWrites.track(dispatch(writeCompanyChoice(code, itemCode, options)));

/** Прогноз, статус или тип клиента из шапки (как в «Звонках»): записалось ли значение. */
export const updateClientChoice =
    (
        field: ClientChoiceField,
        itemCode: string,
        options: { syncInn?: boolean } = {},
    ): AppThunk<Promise<boolean>> =>
    async dispatch =>
        (await dispatch(updateCompanyChoice(CLIENT_CHOICE_CODE[field], itemCode, options))) === 'saved';
