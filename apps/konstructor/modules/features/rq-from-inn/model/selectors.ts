import { createSelector } from '@reduxjs/toolkit';
import type { RootState } from '@/modules/app/model/store';
// прямые пути, мимо баррелей с UI: селекторы читают тесты в node
import { collectExistingRqTypes } from '@/modules/entities/bx-rq/lib/detect-client-type.util';
import { selectClientCard } from '@/modules/entities/client-card/model/selectors';
import { selectCompanyInn } from '@/modules/entities/client-inn/model/selectors';
import { getClientTypeItemCode } from '@/modules/entities/deal/lib/utils/get-deal-client-type.util';
import { selectResolvedClientType } from '@/modules/entities/deal/lib/utils/select-client-type.util';
import { resolveRqFromInnOffer } from '../lib/rq-from-inn-offer.util';
import {
    buildRqFromInnTypeOptions,
    resolveRqFromInnCurrentType,
} from '../lib/rq-from-inn-type.util';

/** Поле «Тип клиента» компании на портале: текущий пункт и все пункты; поля нет — null. */
const selectTypeField = (state: RootState) => selectClientCard(state).clientType;

/** Код типа из сделки, когда в компании он не задан. */
const selectDealTypeCode = (state: RootState): string | null => {
    const resolved = selectResolvedClientType(state);
    return resolved.source === 'deal' && resolved.type ? getClientTypeItemCode(resolved.type) : null;
};

/**
 * Предложение «Создать реквизиты по ИНН»: реквизитов у компании нет, ИНН в ней
 * записан. `op_inn` здесь только читается.
 */
export const selectRqFromInnOffer = createSelector(
    [
        (state: RootState) => state.bxrq.rqs,
        selectCompanyInn,
        (state: RootState) => selectTypeField(state) !== null,
    ],
    (bundle, companyInn, hasTypeField) =>
        resolveRqFromInnOffer({
            hasBundle: bundle !== null,
            savedCount: collectExistingRqTypes(bundle).length,
            companyInn,
            hasTypeField,
        }),
);

/** Варианты типа клиента: пункты поля компании, как у чипа в шапке. */
export const selectRqFromInnTypeOptions = createSelector(
    [(state: RootState) => selectTypeField(state)?.items],
    items => buildRqFromInnTypeOptions(items),
);

/** Заданный тип клиента: компания, без неё сделка. */
export const selectRqFromInnCurrentType = createSelector(
    [(state: RootState) => selectTypeField(state)?.current ?? null, selectDealTypeCode],
    (companyCode, dealCode) => resolveRqFromInnCurrentType({ companyCode, dealCode }),
);
