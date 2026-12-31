import { readFieldValue } from '@workspace/pbx';
import type { RootState } from '@/modules/app/model/store';
import type { PBXField } from '../../portal/model/dto';
// прямым путём: баррель портала тянет thunk'и
import { getServiceOfferPbxSmartEntityId } from '../../portal/lib/portal-util';
import { selectIsServiceSmartMode } from './ServiceOfferSlice';
import type { PeriodPlace, PeriodStore, ServicePeriodMode } from './types';

/**
 * Поля документов открытого периода (даты и номер договора, счёт, поставщик,
 * блок «Поставка»). Текущий период и обычная сделка — поля самой сделки,
 * следующий период отдела сервиса — поля элемента смарта. Значения периодов
 * не пересекаются: правка одного другой не меняет.
 */

/** Какой период открыт; вне отдела сервиса — всегда сама сделка. */
export const selectOpenPeriod = (state: RootState): ServicePeriodMode =>
    selectIsServiceSmartMode(state) ? 'smart' : 'deal';

/** Поля портала для открытого периода; ещё не загружены — null. */
export const selectPeriodFields = (state: RootState): PBXField[] | null =>
    selectIsServiceSmartMode(state)
        ? state.serviceOffer.fields
        : (state.portal.current?.bitrixDeal?.bitrixfields ?? null);

/** Значения полей открытого периода по ключам `UF_CRM_…`. */
export const selectPeriodValues = (state: RootState): Record<string, unknown> | null =>
    selectIsServiceSmartMode(state)
        ? state.serviceOffer.values
        : (state.app.bitrix.deal as Record<string, unknown> | null);

/** Значение поля открытого периода по pbx-коду; поля нет — undefined. */
export const selectPeriodFieldValue = (state: RootState, code: string): unknown =>
    readFieldValue(selectPeriodFields(state), selectPeriodValues(state), code);

/** Куда пишутся поля открытого периода; сделки нет или элемент смарта ещё не создан — null. */
export const selectPeriodPlace = (state: RootState): PeriodPlace | null => {
    const { dealId } = state.app;
    if (!dealId) return null;
    if (!selectIsServiceSmartMode(state)) return { kind: 'deal', dealId };
    const { smartId } = state.serviceOffer;
    const entityTypeId = getServiceOfferPbxSmartEntityId(state.portal.current);
    return smartId && entityTypeId ? { kind: 'smart', dealId, smartId, entityTypeId } : null;
};

/** Где остаётся введённое сейчас: для пометки у полей документов. */
export const selectPeriodStore = (state: RootState): PeriodStore => {
    if (!state.app.dealId) return 'no-deal';
    if (!selectIsServiceSmartMode(state)) return 'deal';
    return state.serviceOffer.smartId ? 'next-period' : 'next-period-unsaved';
};

/** Открыто всё то же место: пока шла запись, не сменили ни сделку, ни период. */
export const isSamePeriodPlace = (state: RootState, place: PeriodPlace): boolean => {
    const now = selectPeriodPlace(state);
    return now !== null && now.kind === place.kind && now.dealId === place.dealId;
};
