import { beforeEach, describe, expect, it, vi } from 'vitest';
import { listOpenCompanyDeals } from '../bx-company-entry.service';

const mocks = vi.hoisted(() => ({ getList: vi.fn() }));
vi.mock('@bitrix/index', () => ({
    Bitrix: { getService: () => ({ deal: { getList: mocks.getList } }) },
}));

beforeEach(() => {
    mocks.getList.mockReset();
});

describe('открытые сделки компании (crm.deal.list)', () => {
    it('список пришёл — он и есть, пустой — сделок нет', async () => {
        mocks.getList.mockResolvedValueOnce({ result: [{ ID: '12' }] });
        await expect(listOpenCompanyDeals(9, 0)).resolves.toEqual([{ ID: '12' }]);

        mocks.getList.mockResolvedValueOnce({ result: [] });
        await expect(listOpenCompanyDeals(9, 0)).resolves.toEqual([]);
    });

    it('ответ без списка «сделок нет» не означает: неизвестно', async () => {
        mocks.getList.mockResolvedValueOnce({});
        await expect(listOpenCompanyDeals(9, 0)).resolves.toBeNull();

        mocks.getList.mockResolvedValueOnce(undefined);
        await expect(listOpenCompanyDeals(9, 0)).resolves.toBeNull();
    });

    it('REST недоступен — неизвестно', async () => {
        mocks.getList.mockRejectedValueOnce(new Error('сеть'));
        await expect(listOpenCompanyDeals(9, 0)).resolves.toBeNull();
    });
});
