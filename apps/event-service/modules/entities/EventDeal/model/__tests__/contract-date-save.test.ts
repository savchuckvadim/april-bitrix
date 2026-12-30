import { beforeEach, describe, expect, it, vi } from 'vitest';
import { setupStore } from '@/modules/app/model/store';
import { EV_DEAL_PROP } from '../../type/event-deal-type';
import { eventDealActions } from '../EventDealSlice';
import { updateDealContractDate } from '../EventDealThunk';

const update = vi.hoisted(() => vi.fn());

vi.mock('@workspace/bitrix', async importOriginal => ({
    ...(await importOriginal<object>()),
    Bitrix: { getService: () => ({ deal: { update } }) },
}));

const OLD_DATE = '2026-01-01';
const NEW_DATE = '2027-01-01';

const openDeal = () => {
    const store = setupStore();
    store.dispatch(
        eventDealActions.setInit({
            dealId: 500,
            contractStart: { bitrixId: 'UF_CRM_START', current: OLD_DATE },
            contractEnd: { bitrixId: 'UF_CRM_END', current: '' },
        }),
    );
    const change = (value: string) =>
        store.dispatch(
            updateDealContractDate(EV_DEAL_PROP.CONTRACT_START, value),
        );
    const getStart = () =>
        store.getState().eventDeal[EV_DEAL_PROP.CONTRACT_START].current;
    const getFailed = () => store.getState().eventDeal.failedProp;
    return { change, getStart, getFailed };
};

describe('дата договора пишется в сделку сразу', () => {
    beforeEach(() => {
        update.mockReset();
        vi.spyOn(console, 'error').mockImplementation(() => undefined);
    });

    it('сохранилась — видна новая', async () => {
        update.mockResolvedValue(true);
        const deal = openDeal();

        await deal.change(NEW_DATE);

        expect(update).toHaveBeenCalledWith(500, { UF_CRM_START: NEW_DATE });
        expect(deal.getStart()).toBe(NEW_DATE);
        expect(deal.getFailed()).toBeNull();
    });

    it.each([
        ['Битрикс отказал', () => update.mockResolvedValueOnce(null)],
        [
            'связь оборвалась',
            () => update.mockRejectedValueOnce(new Error('Network Error')),
        ],
    ])('%s — остаётся прежняя, повтор сохраняет', async (_name, fail) => {
        fail();
        const deal = openDeal();

        await deal.change(NEW_DATE);
        expect(deal.getStart()).toBe(OLD_DATE);
        expect(deal.getFailed()).toBe(EV_DEAL_PROP.CONTRACT_START);

        update.mockResolvedValue(true);
        await deal.change(NEW_DATE);
        expect(deal.getStart()).toBe(NEW_DATE);
        expect(deal.getFailed()).toBeNull();
    });
});
