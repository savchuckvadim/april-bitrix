import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { SnapshotV2 } from '../../model/types';
import { SnapshotHelper } from './snapshot-helper';

const api = vi.hoisted(() => ({ customAxios: vi.fn() }));
vi.mock('@workspace/nest-konstructor-api', () => ({ customAxios: api.customAxios, getKonstructorDeal: () => ({}) }));

const helper = new SnapshotHelper();

beforeEach(() => {
    api.customAxios.mockReset();
});

describe('дописывание слепка сделки', () => {
    it('у чтения и записи есть предел ожидания: зависший запрос не держит сохранения', async () => {
        api.customAxios.mockResolvedValue({ found: false, deal: null });
        await helper.readOwnDealSnapshot('d', 7);
        await helper.amendOwnDealSnapshot({ dealId: 7, domain: 'd' } as SnapshotV2);

        expect(api.customAxios.mock.calls.map(([config]) => config)).toEqual([
            expect.objectContaining({ method: 'GET', params: { domain: 'd', dealId: 7 }, timeout: expect.any(Number) }),
            expect.objectContaining({
                method: 'POST',
                data: expect.objectContaining({ domain: 'd', dealId: 7 }),
                timeout: expect.any(Number),
            }),
        ]);
    });

    it('у сделки есть только слепок периода сервисного отдела: дописывать нечего', async () => {
        api.customAxios.mockResolvedValue({ found: true, deal: { dealId: 7, serviceSmartId: 55 } });
        await expect(helper.readOwnDealSnapshot('d', 7)).resolves.toBeNull();
    });
});
