import type { AppThunk } from '@/modules/app/model/store';
import { appSettingsActions, selectRequisitesLookupEnabled } from '@/modules/entities/app-settings';
// прямые пути, мимо баррелей с UI: thunk'и проверяются тестами в node
import { RqLookupHelper } from '@/modules/entities/bx-rq/lib/api/rq-lookup-helper';
import { rqInnError } from '@/modules/entities/bx-rq/lib/rq-inn-check.util';
import { parseLookupError, sortParties } from '@/modules/entities/bx-rq/lib/rq-lookup.util';
import { bxrqActions } from '@/modules/entities/bx-rq/model/BxRqSlice';
import {
    blurCase,
    openCurrentBaseEdit,
    saveBaseWithLookupAddress,
} from '@/modules/entities/bx-rq/model/BxRqThunk';
import { BX_ADDRESS_TYPE } from '@/modules/entities/bx-rq/model/types';
import { updateClientChoice } from '@/modules/entities/client-card/model/ClientCardThunk';
import { selectClientCard } from '@/modules/entities/client-card/model/selectors';
import { getRqTypeByClientTypeCode } from '@/modules/entities/deal/lib/utils/get-deal-client-type.util';
import { digitsOf } from '@/modules/shared/lib/inn-validate.util';
import { settleWithin } from '@/modules/shared/lib/settle-within.util';
import { buildRqFromInnFill } from '../lib/rq-from-inn-fill.util';
import { isPersonRqType } from '../lib/rq-from-inn-type.util';
import type { RqFromInnLookup, RqFromInnRequest, RqFromInnResult } from './types';

const lookupHelper = new RqLookupHelper();

/** DaData за нашим бэком может не ответить: дольше не ждём, реквизит заполняется вручную. */
export const LOOKUP_TIMEOUT_MS = 15_000;
/** Падежи считает наш бэк; не ответил — сохраняем без них, бэк досчитает их при чтении реквизита. */
const CASE_TIMEOUT_MS = 8_000;

export const LOOKUP_EMPTY_TEXT = 'По этому ИНН в реестре ничего не найдено.';
export const LOOKUP_TIMEOUT_TEXT = 'Поиск по ИНН не ответил вовремя.';
export const TYPE_SAVE_ERROR = 'Не удалось записать тип клиента в компанию. Попробуйте ещё раз.';
const SAVE_ERROR = 'Реквизит не сохранился. Проверьте данные и сохраните ещё раз.';
const UNKNOWN_TYPE_ERROR = 'Для этого типа клиента реквизиты не заводятся. Выберите другой тип.';
const NO_COMPANY_ERROR = 'У сделки нет компании: реквизит записать некуда.';
const NO_TEMPLATE_ERROR = 'Не найден шаблон реквизита этого типа. Обновите страницу.';

const failed = (error: string): RqFromInnResult => ({ kind: 'failed', error });

/**
 * Поиск по ИНН компании для окна «Реквизиты по ИНН». Никогда не бросает:
 * поиск выключен, ИНН не проходит проверку, ничего не нашлось, сбой или нет
 * ответа — окно откроется без данных, с причиной. Отказ «поиск выключен»
 * убирает кнопки поиска до перезагрузки, как у «Заполнить по ИНН».
 */
export const lookupRqFromInn =
    (inn: string): AppThunk<Promise<RqFromInnLookup>> =>
    async (dispatch, getState) => {
        const state = getState();
        if (!selectRequisitesLookupEnabled(state)) return { parties: [], reason: null };
        const innProblem = rqInnError(inn, undefined);
        if (innProblem) return { parties: [], reason: innProblem };
        try {
            const settled = await settleWithin(lookupHelper.byInn(state.app.domain, digitsOf(inn)), LOOKUP_TIMEOUT_MS);
            if (settled.timedOut) return { parties: [], reason: LOOKUP_TIMEOUT_TEXT };
            if (settled.value.length === 0) return { parties: [], reason: LOOKUP_EMPTY_TEXT };
            return { parties: sortParties(settled.value), reason: null };
        } catch (error) {
            const failure = parseLookupError(error);
            if (failure.disabled) dispatch(appSettingsActions.requisitesLookupDisabled());
            return { parties: [], reason: failure.message };
        }
    };

/**
 * «Создать» в окне «Реквизиты по ИНН».
 *
 * 1. Тип клиента отличается от записанного в компании: сначала пишем его (тем
 *    же thunk'ом, что чип в шапке) и ждём. Не записался — стоп, ничего не создано.
 *    Смена типа переключает реквизиты экрана на этот тип.
 * 2. Черновик нового реквизита по пресету типа, ИНН компании в нём.
 * 3. Данных нет: черновик открывается в обычном окне «Новый реквизит».
 * 4. Данные есть: черновик собирается без окна тем же разбором, что у
 *    «Заполнить по ИНН», с падежами, и сохраняется вместе с юридическим
 *    адресом (`saveBaseWithLookupAddress`). Новый реквизит становится текущим,
 *    дальше штатно выравнивается ИНН сделки и компании (`syncCurrentInn`).
 *    У физлица в черновике только ИНН, после сохранения открывается окно правки.
 * 5. Сохранить не вышло: черновик показывается в окне с текстом ошибки.
 *
 * `op_inn` здесь только читается.
 */
export const createRqFromInn =
    (request: RqFromInnRequest): AppThunk<Promise<RqFromInnResult>> =>
    async (dispatch, getState) => {
        const rqType = getRqTypeByClientTypeCode(request.typeCode);
        if (!rqType) return failed(UNKNOWN_TYPE_ERROR);
        const before = getState();
        const domain = before.app.domain;
        const companyId = Number(before.app.bitrix.company?.ID) || 0;
        if (!domain || !companyId) return failed(NO_COMPANY_ERROR);

        if (selectClientCard(before).clientType?.current !== request.typeCode) {
            const saved = await dispatch(updateClientChoice('clientType', request.typeCode));
            if (!saved) return failed(TYPE_SAVE_ERROR);
        }

        const party = request.party;
        dispatch(bxrqActions.startNewRecord({ clientType: rqType, inBackground: party !== null }));
        const draft = getState().bxrq.creating.base;
        if (!draft) return failed(NO_TEMPLATE_ERROR);

        const fill = buildRqFromInnFill({
            inn: request.inn,
            party,
            rqType,
            fields: draft.fields,
            addressFields: draft.address.items.find(item => item.type_id === BX_ADDRESS_TYPE.REGISTERED)?.fields ?? null,
        });
        for (const [code, value] of Object.entries(fill.values)) {
            dispatch(bxrqActions.setBaseProp({ code, value }));
        }
        if (!party) return { kind: 'draft' };

        try {
            await settleWithin(
                Promise.all(fill.blur.map(code => dispatch(blurCase(code, fill.values[code] ?? '')))),
                CASE_TIMEOUT_MS,
            );
            if (fill.address) {
                dispatch(bxrqActions.setLookupAddress({ value: { inn: digitsOf(request.inn), values: fill.address } }));
            }
            await dispatch(saveBaseWithLookupAddress(domain, companyId, rqType));
        } catch (error) {
            // неожиданный сбой: черновик без окна не должен потеряться
            console.error('rq-from-inn: реквизит по ИНН не сохранён', error);
            dispatch(bxrqActions.setError({ code: 'save', value: SAVE_ERROR }));
        }

        if (getState().bxrq.creating.base) {
            dispatch(bxrqActions.showBaseDraft());
            return { kind: 'draft' };
        }
        if (isPersonRqType(rqType)) dispatch(openCurrentBaseEdit(rqType));
        return { kind: 'saved' };
    };
