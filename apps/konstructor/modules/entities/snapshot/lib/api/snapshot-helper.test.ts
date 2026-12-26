import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { SnapshotV2 } from '../../model/types';
import { createSnapshotWrites } from '../snapshot-writes.util';
import { SAVE_TIMEOUT_MS, SnapshotHelper } from './snapshot-helper';

const api = vi.hoisted(() => ({ customAxios: vi.fn() }));
vi.mock('@workspace/nest-konstructor-api', () => ({ customAxios: api.customAxios, getKonstructorDeal: () => ({}) }));

const helper = new SnapshotHelper();

beforeEach(() => {
    api.customAxios.mockReset();
});

describe('сохранение слепка: предел ожидания', () => {
    afterEach(() => {
        vi.useRealTimers();
    });

    it('запрос сохранения уходит с пределом ожидания', async () => {
        api.customAxios.mockResolvedValue({});
        await helper.saveSnapshot({ dealId: 7, domain: 'd' } as SnapshotV2);

        expect(api.customAxios).toHaveBeenCalledWith(
            expect.objectContaining({
                url: '/api/konstructor/deal',
                method: 'POST',
                data: expect.objectContaining({ domain: 'd', dealId: 7 }),
                timeout: SAVE_TIMEOUT_MS,
            }),
        );
    });

    it('зависший запрос держит следующие сохранения той же записи не дольше предела', async () => {
        vi.useFakeTimers();
        const sent: string[] = [];
        // ответа нет: запрос обрывается по пределу, как это делает axios
        api.customAxios.mockImplementationOnce(
            (config: { timeout: number }) =>
                new Promise((_, reject) => {
                    sent.push('hung');
                    setTimeout(() => reject(new Error(`timeout of ${config.timeout}ms exceeded`)), config.timeout);
                }),
        );
        api.customAxios.mockImplementationOnce(async () => {
            sent.push('next');
            return {};
        });
        const writes = createSnapshotWrites();
        const snapshot = { dealId: 7, domain: 'd' } as SnapshotV2;

        const hung = writes.save(() => helper.saveSnapshot(snapshot)).catch((error: Error) => error.message);
        const next = writes.save(() => helper.saveSnapshot({ ...snapshot, userId: 2 } as SnapshotV2));
        await vi.advanceTimersByTimeAsync(SAVE_TIMEOUT_MS - 1);
        expect(sent).toEqual(['hung']);

        await vi.advanceTimersByTimeAsync(1);
        await next;
        expect(sent).toEqual(['hung', 'next']);
        // зависшее сохранение само кончилось ошибкой предела
        await expect(hung).resolves.toMatch(/timeout of \d+ms exceeded/);
    });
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
