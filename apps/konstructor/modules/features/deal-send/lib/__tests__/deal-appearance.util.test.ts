import { describe, expect, it, vi } from 'vitest';
import {
    DEAL_APPEARANCE_POLL,
    waitForDealAppearance,
    type DealAppearancePollOptions,
    type DealAppearanceStatus,
} from '../deal-appearance.util';

const status = (patch: Partial<DealAppearanceStatus> = {}): DealAppearanceStatus => ({
    dealId: null,
    done: false,
    error: null,
    ...patch,
});

const options = (patch: Partial<DealAppearancePollOptions> = {}): DealAppearancePollOptions => ({
    pauseMs: attempt => attempt,
    maxAttempts: 5,
    slowAfterAttempts: 2,
    wait: vi.fn(() => Promise.resolve()),
    ...patch,
});

describe('ожидание номера новой сделки', () => {
    it('номер в первом же ответе: сделка есть, запись полей ждать не нужно, о медленном Битриксе молчим', async () => {
        const fetchStatus = vi.fn().mockResolvedValue(status({ dealId: 700 }));
        const onSlow = vi.fn();

        const result = await waitForDealAppearance('op-1', fetchStatus, onSlow, options());

        expect(result).toEqual({ kind: 'appeared', dealId: 700 });
        expect(fetchStatus).toHaveBeenCalledWith('op-1');
        expect(onSlow).not.toHaveBeenCalled();
    });

    it('сделку успели сохранить позже: это видно вместе с номером', async () => {
        const fetchStatus = vi
            .fn()
            .mockResolvedValue(status({ dealId: 700, done: true, result: { superseded: true } }));

        expect(await waitForDealAppearance('op-1', fetchStatus, vi.fn(), options())).toEqual({
            kind: 'appeared',
            dealId: 700,
            isSuperseded: true,
        });
    });

    it('номера долго нет: один раз сообщаем, что Битрикс отвечает медленно, и ждём дальше', async () => {
        const fetchStatus = vi
            .fn()
            .mockResolvedValueOnce(status())
            .mockResolvedValueOnce(status({ error: 'Битрикс не ответил' }))
            .mockResolvedValueOnce(status())
            .mockResolvedValueOnce(status({ dealId: 700 }));
        const onSlow = vi.fn();
        const opts = options();

        const result = await waitForDealAppearance('op-1', fetchStatus, onSlow, opts);

        expect(result).toEqual({ kind: 'appeared', dealId: 700 });
        expect(onSlow).toHaveBeenCalledTimes(1);
        expect(vi.mocked(opts.wait).mock.calls).toEqual([[0], [1], [2], [3]]);
    });

    it('попытки кончились без сделки: причина бэка', async () => {
        const fetchStatus = vi.fn().mockResolvedValue(status({ done: true, error: 'нет прав на создание' }));

        const result = await waitForDealAppearance('op-1', fetchStatus, vi.fn(), options());

        expect(result).toEqual({ kind: 'failed', reason: 'нет прав на создание' });
    });

    it('сделка создана, а поля не записались: сделка есть, итог записи покажет следующий шаг', async () => {
        const fetchStatus = vi.fn().mockResolvedValue(status({ dealId: 700, done: true, error: 'Bitrix 500' }));

        expect(await waitForDealAppearance('op-1', fetchStatus, vi.fn(), options())).toEqual({
            kind: 'appeared',
            dealId: 700,
        });
    });

    it('сбой самого опроса ожидание не прерывает', async () => {
        const fetchStatus = vi
            .fn()
            .mockRejectedValueOnce(new Error('сеть'))
            .mockResolvedValue(status({ dealId: 700 }));

        expect(await waitForDealAppearance('op-1', fetchStatus, vi.fn(), options())).toEqual({
            kind: 'appeared',
            dealId: 700,
        });
    });

    it('время вышло: исход неизвестен', async () => {
        const fetchStatus = vi.fn().mockResolvedValue(status());

        expect(await waitForDealAppearance('op-1', fetchStatus, vi.fn(), options())).toEqual({ kind: 'pending' });
        expect(fetchStatus).toHaveBeenCalledTimes(5);
    });
});

describe('темп опроса', () => {
    const waitedBefore = (attempts: number): number =>
        Array.from({ length: attempts }, (_, attempt) => DEAL_APPEARANCE_POLL.pauseMs(attempt)).reduce(
            (sum, pause) => sum + pause,
            0,
        );

    it('первый вопрос через полсекунды, «медленно» через 8 с, всего около пятнадцати минут', () => {
        expect(waitedBefore(1)).toBe(500);
        expect(waitedBefore(DEAL_APPEARANCE_POLL.slowAfterAttempts)).toBe(8_000);
        expect(waitedBefore(DEAL_APPEARANCE_POLL.maxAttempts)).toBe(905_000);
    });
});
