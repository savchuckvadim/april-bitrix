import { configureStore } from '@reduxjs/toolkit';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { RootState } from '@/modules/app/model/store';
import { NETWORK_ERROR_TEXT } from '@/modules/shared/lib/request-error.util';
import { rootStateWith } from '../../../document-payload/lib/__fixtures__/root-state';
import { oneGarantGeneral } from '../../../offer-document/lib/__fixtures__/variants-state';
import { loadHandover, sendHandover } from '../ServiceHandoverThunk';
import type { HandoverInput, HandoverPrepared, HandoverPrepareRequest, HandoverRequest, HandoverResult } from '../types';

const mocks = vi.hoisted(() => ({
    prepare: vi.fn<(request: HandoverPrepareRequest) => Promise<HandoverPrepared>>(),
    send: vi.fn<(request: HandoverRequest) => Promise<HandoverResult>>(),
}));

vi.mock('../../lib/api/service-handover-helper', () => ({
    ServiceHandoverHelper: class {
        prepare = mocks.prepare;
        send = mocks.send;
    },
}));

const makeStore = (state: RootState = rootStateWith(oneGarantGeneral())) =>
    configureStore({
        reducer: (current: RootState = state) => current,
        middleware: getDefault => getDefault({ serializableCheck: false, immutableCheck: false }),
    });

const PREPARED: HandoverPrepared = {
    companyId: 1,
    companyTitle: 'ООО Ромашка',
    currentRegistrationList: '61-000-001',
    complectArmIds: [],
    existingServiceDeal: null,
    isServiceDealCheckFailed: false,
};

const RESULT: HandoverResult = { dealId: 321, action: 'created', variantsCopied: 1, warnings: [] };

const INPUT: HandoverInput = {
    reportFile: 'https://api/report',
    operationId: 'op-1',
    registrationList: '',
    armIds: [],
    managerId: 77,
    mode: 'create',
    knownServiceDealId: null,
};

/** Отказ бэка с текстом для менеджера. */
const refusal = (status: number, message: string) => ({ isAxiosError: true, response: { status, data: { message } } });

beforeEach(() => {
    mocks.prepare.mockReset();
    mocks.send.mockReset();
});

describe('данные окна передачи', () => {
    it('запрос по сделке, из которой открыт конструктор', async () => {
        mocks.prepare.mockResolvedValue(PREPARED);

        expect(await makeStore().dispatch(loadHandover())).toEqual({ ok: true, data: PREPARED });
        expect(mocks.prepare).toHaveBeenCalledWith({ domain: 'gsr.bitrix24.ru', sourceDealId: 129487 });
    });

    it('сделки нет: понятная причина, без запроса', async () => {
        const state = rootStateWith(oneGarantGeneral());

        const outcome = await makeStore({ ...state, app: { ...state.app, dealId: null } }).dispatch(loadHandover());

        expect(outcome).toEqual({ ok: false, error: expect.stringContaining('без сделки') });
        expect(mocks.prepare).not.toHaveBeenCalled();
    });

    it('отказ бэка показывается его текстом', async () => {
        mocks.prepare.mockRejectedValue(refusal(400, 'Передача в сервис без заявки выключена в настройках портала'));

        expect(await makeStore().dispatch(loadHandover())).toEqual({
            ok: false,
            error: 'Передача в сервис без заявки выключена в настройках портала',
        });
    });
});

describe('передача', () => {
    it('ответ бэка доходит до окна', async () => {
        mocks.send.mockResolvedValue(RESULT);

        expect(await makeStore().dispatch(sendHandover(INPUT))).toEqual({ ok: true, data: RESULT });
        expect(mocks.send).toHaveBeenCalledWith(expect.objectContaining({ managerOsId: 77, operationId: 'op-1' }));
    });

    it('сервисная сделка появилась, пока окно было открыто: причина с номером', async () => {
        const reason = 'По этой сделке уже есть открытая сервисная сделка № 300';
        mocks.send.mockRejectedValue(refusal(409, reason));

        expect(await makeStore().dispatch(sendHandover(INPUT))).toEqual({ ok: false, error: reason });
    });

    it('связь оборвалась: русский текст, повтор делает менеджер с тем же ключом', async () => {
        mocks.send.mockRejectedValueOnce({ isAxiosError: true }).mockResolvedValueOnce(RESULT);
        const store = makeStore();

        expect(await store.dispatch(sendHandover(INPUT))).toEqual({ ok: false, error: NETWORK_ERROR_TEXT });
        expect(await store.dispatch(sendHandover(INPUT))).toEqual({ ok: true, data: RESULT });
        expect(mocks.send.mock.calls.map(([request]) => request.operationId)).toEqual(['op-1', 'op-1']);
    });
});
