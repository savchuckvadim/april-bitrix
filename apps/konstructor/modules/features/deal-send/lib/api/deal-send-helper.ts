import {
    customAxios,
    getKonstructorDealSend,
    type DealSendStatusResponseDto,
} from '@workspace/nest-konstructor-api';
import type { DealCreateAccepted, DealCreateRequest } from '../../model/deal-create.types';
import type { DealSendRequest, DealSendResponse } from '../build-deal-send.util';
import type { DealAppearanceStatus } from '../deal-appearance.util';

const CREATE_IN_BACKGROUND_PATH = '/api/konstructor/deal-send/background';

/** konstructor/deal-send — ЕДИНСТВЕННОЕ место импорта api-пакета для фичи. */
export class DealSendHelper {
    private api = getKonstructorDealSend();

    /** POST konstructor/deal-send */
    async send(request: DealSendRequest): Promise<DealSendResponse> {
        return this.api.dealSendSend(request);
    }

    /**
     * POST konstructor/deal-send/background — новая сделка: ответ сразу, создаёт
     * очередь бэка. Ручки ещё нет в orval, поэтому `customAxios`.
     */
    async createInBackground(request: DealCreateRequest): Promise<DealCreateAccepted> {
        return customAxios<DealCreateAccepted>({
            url: CREATE_IN_BACKGROUND_PATH,
            method: 'POST',
            data: request,
        });
    }

    /** GET konstructor/deal-send/status/:operationId — номер новой сделки и итог записи полей и строк */
    async status(operationId: string): Promise<DealSendStatusResponseDto & DealAppearanceStatus> {
        return this.api.dealSendStatus(operationId);
    }
}
