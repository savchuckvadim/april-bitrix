// поиск открытой сделки компании — тот же, что на входе из карточки компании
import { findOpenCompanyDeal } from '@/modules/app/lib/initialize/app-init/company-entry.util';
import type { RootState } from '@/modules/app/model/store';
import { getSalesFunnelScope } from '@/modules/entities/portal';
import { buildCurrentSnapshotV2, toSnapshotBody } from '@/modules/entities/snapshot';
import { requestErrorStatus } from '@/modules/shared/lib/request-error.util';
import type { DealSendHelper } from '../lib/api/deal-send-helper';
import type { DealSendRequest, DealSendResponse } from '../lib/build-deal-send.util';
import { companyDealRefusal } from '../lib/company-deal-check.util';
import { waitForDealAppearance } from '../lib/deal-appearance.util';
import type { DealCreateAccepted, DealCreateRequest, DealSendAccepted } from './deal-create.types';

export interface NewDealInput {
    /** Состояние на начало отправки: из него же собрано тело запроса */
    state: RootState;
    request: DealSendRequest;
    requestKey: string;
    /** Битрикс отвечает медленно: пора сказать об этом менеджеру */
    onSlow: () => void;
}

export const DEAL_CREATE_NO_ANSWER_TEXT =
    'Битрикс не ответил, создана ли сделка. Подождите минуту и нажмите ещё раз: если сделка уже есть, вторая не появится';
export const DEAL_CREATE_FAILED_TEXT = 'Сделка не создана, нажмите ещё раз';

const createRequestOf = ({ state, request, requestKey }: NewDealInput): DealCreateRequest => {
    const { dealId: _dealId, target: _target, ...body } = request;
    const snapshot = buildCurrentSnapshotV2(state, { withDocuments: true, isNewDeal: true });
    return { ...body, requestKey, snapshot: snapshot && toSnapshotBody(snapshot) };
};

/** Причина от бэка для менеджера: служебные тексты очереди («job stalled…») не показываем. */
const creationErrorText = (reason: string | null): string =>
    reason && /[а-яё]/i.test(reason) ? reason : DEAL_CREATE_FAILED_TEXT;

/**
 * Бэк без фоновой ручки (выкладку откатили): сделку создаёт прежний запрос, и
 * открытую сделку компании перед ним ищет браузер. Фоновое создание ищет её само.
 */
const createDirectly = async (
    helper: DealSendHelper,
    { state, request, requestKey }: NewDealInput,
): Promise<DealSendResponse> => {
    const companyId = Number(state.app.bitrix.company?.ID) || 0;
    if (companyId) {
        // портал ещё не загрузился — воронки нет, поиск скажет «неизвестно»
        const lookup = await findOpenCompanyDeal(companyId, getSalesFunnelScope(state.portal?.current ?? null));
        const refusal = companyDealRefusal(lookup, requestKey);
        if (refusal) throw new Error(refusal);
    }
    return helper.send(request);
};

/**
 * Новая сделка фоном. Бэк отвечает сразу, Битрикса ждёт его очередь: обрыв
 * связи и медленный портал создание не рвут, а повтор второй сделки не заводит.
 * Открытую сделку компании бэк ищет сам, прямо перед созданием.
 * Вместе с запросом уходит сборка: бэк сохранит её под сделкой, даже если
 * вкладку закрыли. Номер сделки виден в статусе задания раньше, чем допишутся
 * её поля, поэтому ответ собран как у обычной отправки, и дальше они идут
 * одинаково. Сделка не появилась — ошибка с причиной для менеджера.
 */
export const createNewDeal = async (helper: DealSendHelper, input: NewDealInput): Promise<DealSendAccepted> => {
    let accepted: DealCreateAccepted;
    try {
        accepted = await helper.createInBackground(createRequestOf(input));
    } catch (error) {
        if (requestErrorStatus(error) === 404) return createDirectly(helper, input);
        throw error;
    }

    const { operationId, skipped, warnings } = accepted;
    const appearance = await waitForDealAppearance(operationId, id => helper.status(id), input.onSlow);
    if (appearance.kind === 'pending') throw new Error(DEAL_CREATE_NO_ANSWER_TEXT);
    if (appearance.kind === 'failed') throw new Error(creationErrorText(appearance.reason));
    const { dealId, isSuperseded } = appearance;
    return { dealId, created: true, skipped, operationId, warnings, isSuperseded };
};
