import type { AppThunk } from '@/modules/app/model/store';
import { requestErrorText } from '@/modules/shared/lib/request-error.util';
import { SUPPLY_REPORT_NO_CONTENT, refreshSupplyFileLinks } from '../../supply-report-document';
import { ServiceHandoverHelper } from '../lib/api/service-handover-helper';
import { buildHandoverRequest } from '../lib/build-handover-request.util';
import type { HandoverInput, HandoverPrepared, HandoverResult } from './types';

const helper = new ServiceHandoverHelper();

export type HandoverOutcome<T> = { ok: true; data: T } | { ok: false; error: string };

/** Данные окна: рег. лист компании, id комплектов и уже созданная сервисная сделка. */
export const loadHandover =
    (): AppThunk<Promise<HandoverOutcome<HandoverPrepared>>> => async (_dispatch, getState) => {
        const { domain, dealId } = getState().app;
        if (!dealId) return { ok: false, error: 'Конструктор открыт без сделки: передавать нечего' };
        try {
            return { ok: true, data: await helper.prepare({ domain, sourceDealId: dealId }) };
        } catch (error) {
            return { ok: false, error: requestErrorText(error, 'Данные для передачи не загрузились') };
        }
    };

/**
 * Передача в отдел сервиса. Повторное нажатие после обрыва связи идёт с тем же
 * operationId: бэк найдёт уже созданную сделку и второй не заведёт. Файлы,
 * которые лежат в сделке, уходят ссылкой со свежим ключом.
 */
export const sendHandover =
    (input: HandoverInput): AppThunk<Promise<HandoverOutcome<HandoverResult>>> =>
    async (dispatch, getState) => {
        await dispatch(refreshSupplyFileLinks());
        const request = buildHandoverRequest(getState(), input);
        if (!request) return { ok: false, error: SUPPLY_REPORT_NO_CONTENT };
        try {
            return { ok: true, data: await helper.send(request) };
        } catch (error) {
            return { ok: false, error: requestErrorText(error, 'Передать в отдел сервиса не удалось') };
        }
    };
