import { createAsyncThunk } from '@reduxjs/toolkit';
import { findUfKey } from '@workspace/pbx';
import { appActions } from '@/modules/app/model/AppSlice';
import type { RootState } from '@/modules/app/model/store';
import { updateDeal } from '../lib/service/deal-update.service';

/** Отказ updateDealField, когда поля нет на портале: настройка портала, менеджеру нечего исправлять. */
export const DEAL_FIELD_NOT_FOUND = 'Field not found';

export interface UpdateDealFieldPayload {
    dealId?: number;
    value: string | number;
    /** pbx-код поля сделки */
    fieldCode: string;
}

/**
 * Поле сделки по pbx-коду → Битрикс. Ключ — полный `UF_CRM_<bitrixId>`: в
 * слепке портала bitrixId без префикса, а поле с голым bitrixId Битрикс молча
 * пропускал — значение не сохранялось, ошибки не было (22.12.2026).
 *
 * После записи сделка в сторе правится тем же значением: экраны КП, договора
 * и отчёта о поставке читают поля из `app.bitrix.deal` и до перезагрузки
 * видят записанное, а не прежнее.
 */
export const updateDealField = createAsyncThunk(
    'deal/updateDealField',

    async (payload: UpdateDealFieldPayload, { rejectWithValue, getState, dispatch }) => {
        try {
            const { value } = payload;
            const state = getState() as RootState;
            const dealId = payload.dealId || state.app.bitrix.deal?.ID;
            const portal = state.portal.current;
            if (!dealId) {
                return rejectWithValue('Deal ID is required');
            }
            if (!portal) {
                return rejectWithValue('Portal is required');
            }
            const fieldKey = findUfKey(portal.bitrixDeal?.bitrixfields, payload.fieldCode);
            if (!fieldKey) {
                return rejectWithValue(DEAL_FIELD_NOT_FOUND);
            }
            await updateDeal(dealId, fieldKey, value);
            dispatch(appActions.patchDeal({ [fieldKey]: value }));

            return {
                fieldKey: payload.fieldCode,
                value: payload.value,
            };
        } catch (error) {
            const errorMessage =
                error instanceof Error
                    ? error.message
                    : 'Неизвестная ошибка при обновлении поля сделки';
            return rejectWithValue(errorMessage);
        }
    },
);
