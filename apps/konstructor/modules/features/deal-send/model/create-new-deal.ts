import type { RootState } from '@/modules/app/model/store';
import { buildCurrentSnapshotV2, toSnapshotBody } from '@/modules/entities/snapshot';
import { requestErrorStatus } from '@/modules/shared/lib/request-error.util';
import type { DealSendHelper } from '../lib/api/deal-send-helper';
import type { DealSendRequest, DealSendResponse } from '../lib/build-deal-send.util';
import { waitForDealAppearance } from '../lib/deal-appearance.util';
import type { DealCreateAccepted, DealCreateRequest } from './deal-create.types';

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

/**
 * Новая сделка фоном. Бэк отвечает сразу, Битрикса ждёт его очередь: обрыв
 * связи и медленный портал создание не рвут, а повтор второй сделки не заводит.
 * Вместе с запросом уходит сборка: бэк сохранит её под сделкой, даже если
 * вкладку закрыли. Номер сделки виден в статусе задания раньше, чем допишутся
 * её поля, поэтому ответ собран как у обычной отправки, и дальше они идут
 * одинаково. Сделка не появилась — ошибка с причиной для менеджера.
 */
export const createNewDeal = async (helper: DealSendHelper, input: NewDealInput): Promise<DealSendResponse> => {
    let accepted: DealCreateAccepted;
    try {
        accepted = await helper.createInBackground(createRequestOf(input));
    } catch (error) {
        // бэк без фоновой ручки (выкладку откатили) — создаём прежним запросом
        if (requestErrorStatus(error) === 404) return helper.send(input.request);
        throw error;
    }

    const { operationId, skipped, warnings } = accepted;
    const appearance = await waitForDealAppearance(operationId, id => helper.status(id), input.onSlow);
    if (appearance.kind === 'pending') throw new Error(DEAL_CREATE_NO_ANSWER_TEXT);
    if (appearance.kind === 'failed') throw new Error(appearance.reason || DEAL_CREATE_FAILED_TEXT);
    return { dealId: appearance.dealId, created: true, skipped, operationId, warnings };
};
