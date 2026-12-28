import { customAxios } from '@workspace/nest-konstructor-api';
import type { HandoverPrepared, HandoverPrepareRequest, HandoverRequest, HandoverResult } from '../../model/types';

const HANDOVER_PATH = '/api/supply/direct-service-deal';

/**
 * Передача в отдел сервиса без заявки RPA: ЕДИНСТВЕННОЕ место, где слайс
 * касается api-пакета. Идёт через `customAxios`, как другие ручки, которых
 * ещё нет в orval. Без повторов: передача пишет в Битрикс.
 */
export class ServiceHandoverHelper {
    prepare(request: HandoverPrepareRequest): Promise<HandoverPrepared> {
        return customAxios<HandoverPrepared>({ url: `${HANDOVER_PATH}/prepare`, method: 'POST', data: request });
    }

    send(request: HandoverRequest): Promise<HandoverResult> {
        return customAxios<HandoverResult>({ url: HANDOVER_PATH, method: 'POST', data: request });
    }
}
