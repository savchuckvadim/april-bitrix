import { createSelector } from '@reduxjs/toolkit';
import type { RootState } from '@/modules/app/model/store';
// прямые пути, мимо баррелей с UI: селекторы читают тесты в node
import { collectExistingRqTypes } from '@/modules/entities/bx-rq/lib/detect-client-type.util';
import { selectClientCard } from '@/modules/entities/client-card/model/selectors';
import { selectCompanyInn } from '@/modules/entities/client-inn/model/selectors';
import { readClientTypeItem } from '@/modules/entities/deal/lib/utils/get-deal-client-type.util';
import { resolveRqFromInnOffer } from '../lib/rq-from-inn-offer.util';
import {
    buildRqFromInnTypeOptions,
    resolveRqFromInnCurrentType,
} from '../lib/rq-from-inn-type.util';

/** Поле «Тип клиента» компании на портале: текущий пункт и все пункты; поля нет — null. */
const selectTypeField = (state: RootState) => selectClientCard(state).clientType;

/** Пункт «Тип клиента» сделки, как он записан: настоящий код и подпись. */
const selectDealTypeItem = (state: RootState) =>
    readClientTypeItem(state.portal.current?.bitrixDeal?.bitrixfields, state.app.bitrix.deal);

/** Варианты типа клиента: пункты поля компании с пресетом реквизита, как у чипа в шапке. */
export const selectRqFromInnTypeOptions = createSelector(
    [(state: RootState) => selectTypeField(state)?.items],
    items => buildRqFromInnTypeOptions(items),
);

/**
 * Предложение «Создать реквизиты по ИНН»: реквизитов у компании нет, ИНН в ней
 * записан, тип клиента есть из чего выбрать. `op_inn` здесь только читается.
 */
export const selectRqFromInnOffer = createSelector(
    [
        (state: RootState) => state.bxrq.rqs,
        selectCompanyInn,
        (state: RootState) => selectRqFromInnTypeOptions(state).length > 0,
    ],
    (bundle, companyInn, hasTypeOptions) =>
        resolveRqFromInnOffer({
            hasBundle: bundle !== null,
            savedCount: collectExistingRqTypes(bundle).length,
            companyInn,
            hasTypeOptions,
        }),
);

/**
 * Заданный тип клиента: пункт компании, без него пункт сделки. Код берётся как
 * записан в поле (`layer` остаётся `layer`), подпись — название пункта.
 */
export const selectRqFromInnCurrentType = createSelector(
    [
        (state: RootState) => selectTypeField(state)?.current ?? null,
        (state: RootState) => selectTypeField(state)?.currentName ?? null,
        (state: RootState) => selectDealTypeItem(state)?.code ?? null,
        (state: RootState) => selectDealTypeItem(state)?.name ?? null,
    ],
    (companyCode, companyName, dealCode, dealName) =>
        resolveRqFromInnCurrentType({
            company: companyCode ? { code: companyCode, name: companyName ?? companyCode } : null,
            deal: dealCode ? { code: dealCode, name: dealName ?? dealCode } : null,
        }),
);
