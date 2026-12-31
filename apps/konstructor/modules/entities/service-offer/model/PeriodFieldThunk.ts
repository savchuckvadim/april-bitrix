import { findPortalField, ufKey } from '@workspace/pbx';
import { appActions } from '@/modules/app/model/AppSlice';
import type { AppThunk } from '@/modules/app/model/store';
// прямыми путями: модуль берут слушатели оболочки, баррель сделки тянет хуки
import { DEAL_FIELD_NOT_FOUND, updateDealField } from '../../deal/model/DealThunk';
import { getServiceOfferPbxSmartEntityId } from '../../portal/lib/portal-util';
import { readPeriodEntity } from '../lib/service/period-entity.service';
import { updateServiceOfferItem } from '../lib/service/service-offer-item.service';
import { toServiceOfferValue } from '../lib/service-offer-values.util';
import { isSamePeriodPlace, selectOpenPeriod, selectPeriodFields, selectPeriodPlace } from './period-fields.selectors';
import { serviceOfferActions } from './ServiceOfferSlice';
import type { ServicePeriodMode } from './types';

/** Итог записи поля: записано, поля на портале нет (писать некуда) или сбой с причиной. */
export type PeriodFieldWrite = { kind: 'saved' } | { kind: 'no-field' } | { kind: 'failed'; error: string };

export interface PeriodFieldPayload {
    dealId: number;
    /** pbx-код поля */
    code: string;
    value: string | number;
    /**
     * Период, в котором значение ввели. Запись, стоявшая в очереди, уходит в него,
     * даже если открыли другой; не передан — открытый сейчас.
     */
    period?: ServicePeriodMode;
}

const errorText = (error: unknown): string => (error instanceof Error ? error.message : 'Битрикс не ответил');

/**
 * Поле → элемент смарта следующего периода. Элемента ещё нет (период открыли
 * впервые и не сохранили) — значение ждёт его в `pending` и уходит, как только
 * элемент создан. Сделка при этом не меняется.
 */
const writeSmartField =
    ({ dealId, code, value }: PeriodFieldPayload): AppThunk<Promise<PeriodFieldWrite>> =>
    async (dispatch, getState) => {
        const state = getState();
        const { fields, smartId } = state.serviceOffer;
        const field = findPortalField(fields, code);
        if (!field) return { kind: 'no-field' };
        const entityTypeId = getServiceOfferPbxSmartEntityId(state.portal.current);
        const patch = { [ufKey(field)]: value };
        const data = { [field.bitrixCamelId]: toServiceOfferValue(field, value) };
        if (!smartId || !entityTypeId) {
            dispatch(serviceOfferActions.valuesPatched(patch));
            dispatch(serviceOfferActions.pendingAdded(data));
            return { kind: 'saved' };
        }
        try {
            await updateServiceOfferItem({ entityTypeId, smartId }, data);
        } catch (error) {
            return { kind: 'failed', error: errorText(error) };
        }
        if (getState().app.dealId === dealId) dispatch(serviceOfferActions.valuesPatched(patch));
        return { kind: 'saved' };
    };

/**
 * Поле документа → туда, где живёт период: текущий и обычная сделка — в поле
 * сделки, следующий период отдела сервиса — в элемент смарта.
 */
export const writePeriodField =
    (payload: PeriodFieldPayload): AppThunk<Promise<PeriodFieldWrite>> =>
    async (dispatch, getState) => {
        const period = payload.period ?? selectOpenPeriod(getState());
        if (period === 'smart') return dispatch(writeSmartField(payload));
        const { dealId, code, value } = payload;
        const result = await dispatch(updateDealField({ dealId, value, fieldCode: code }));
        if (!updateDealField.rejected.match(result)) return { kind: 'saved' };
        if (result.payload === DEAL_FIELD_NOT_FOUND) return { kind: 'no-field' };
        return { kind: 'failed', error: typeof result.payload === 'string' ? result.payload : 'Битрикс не ответил' };
    };

/** Значения полей периода → стор: сделка или элемент смарта. */
export const patchPeriodValues =
    (period: ServicePeriodMode, patch: Record<string, unknown>): AppThunk =>
    dispatch => {
        if (period === 'smart') dispatch(serviceOfferActions.valuesPatched(patch));
        else dispatch(appActions.patchDeal(patch));
    };

/**
 * По ⟳ следующий период остаётся открытым, а поля его элемента перечитываются:
 * их могли поменять в Битриксе. Не прочитались — остаются прежние.
 */
export const rereadNextPeriod = (): AppThunk<Promise<void>> => async (dispatch, getState) => {
    const place = selectPeriodPlace(getState());
    const fields = selectPeriodFields(getState());
    if (place?.kind !== 'smart' || !fields) return;
    const values = await readPeriodEntity(place, fields);
    if (values && isSamePeriodPlace(getState(), place)) dispatch(serviceOfferActions.valuesPatched(values));
};

/** Элемент смарта создан: поля, введённые до него, уходят одной записью. */
export const flushPendingPeriodFields = (): AppThunk<Promise<void>> => async (dispatch, getState) => {
    const state = getState();
    const { smartId, pending } = state.serviceOffer;
    const entityTypeId = getServiceOfferPbxSmartEntityId(state.portal.current);
    if (!smartId || !entityTypeId || !Object.keys(pending).length) return;
    try {
        await updateServiceOfferItem({ entityTypeId, smartId }, pending);
        dispatch(serviceOfferActions.pendingWritten(pending));
    } catch (error) {
        console.warn('service-offer: поля следующего периода не записаны', error);
        dispatch(serviceOfferActions.pendingDropped());
        dispatch(
            serviceOfferActions.refused(
                `Поля документов следующего периода не записались: ${errorText(error)}. Откройте документ и введите их ещё раз`,
            ),
        );
    }
};
