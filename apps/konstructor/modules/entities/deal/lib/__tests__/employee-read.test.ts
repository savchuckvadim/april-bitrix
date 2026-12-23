import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { IBXUser } from '@bitrix/domain/interfaces/bitrix.interface';
import { readEmployee, readEmployeeWithRetry, resetEmployeeReads } from '../service/employee-read.service';

/**
 * Чтение сотрудника по ID: общий запрос, пока он в пути; итог found/missing
 * помнится на сессию; пустой ответ окончательный; сбой повторяется; общий
 * предел ожидания сбрасывает зависшее чтение.
 */
const mocks = vi.hoisted(() => ({
    getByIds: vi.fn<(ids: number[], select: string[]) => Promise<IBXUser[]>>(),
}));

vi.mock('@bitrix/bitrix', () => ({
    Bitrix: { getService: () => ({ user: { getByIds: mocks.getByIds } }) },
}));

const employee = { ID: '12', NAME: 'Анна' } as IBXUser;
const NO_PAUSE = { delayMs: 0 };
const never = () => new Promise<IBXUser[]>(() => undefined);

describe('чтение сотрудника', () => {
    beforeEach(() => {
        vi.resetAllMocks();
        resetEmployeeReads();
        vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    });
    afterEach(() => {
        vi.useRealTimers();
    });

    it('пока чтение в пути, второй вызов получает тот же запрос', async () => {
        mocks.getByIds.mockResolvedValue([employee]);
        const [first, second] = await Promise.all([readEmployee(12), readEmployee(12)]);
        expect(first).toEqual({ kind: 'found', user: employee });
        expect(second).toEqual(first);
        expect(mocks.getByIds).toHaveBeenCalledTimes(1);
    });

    it('прочитанный сотрудник помнится на сессию: следующий документ запроса не шлёт', async () => {
        mocks.getByIds.mockResolvedValue([employee]);
        await readEmployeeWithRetry(12, NO_PAUSE);
        expect(await readEmployeeWithRetry(12, NO_PAUSE)).toEqual({ kind: 'found', user: employee });
        expect(mocks.getByIds).toHaveBeenCalledTimes(1);
    });

    it('пустой ответ окончательный: без повторов, и следующий документ тоже без запроса', async () => {
        mocks.getByIds.mockResolvedValue([]);
        expect(await readEmployeeWithRetry(12, NO_PAUSE)).toEqual({ kind: 'missing' });
        expect(await readEmployeeWithRetry(12, NO_PAUSE)).toEqual({ kind: 'missing' });
        expect(mocks.getByIds).toHaveBeenCalledTimes(1);
    });

    it('«Повторить» читает заново поверх запомненного итога', async () => {
        mocks.getByIds.mockResolvedValueOnce([]).mockResolvedValueOnce([employee]);
        await readEmployeeWithRetry(12, NO_PAUSE);
        expect(await readEmployeeWithRetry(12, { ...NO_PAUSE, force: true })).toEqual({ kind: 'found', user: employee });
        expect(mocks.getByIds).toHaveBeenCalledTimes(2);
    });

    it('сбой повторяется дважды и не запоминается', async () => {
        mocks.getByIds.mockRejectedValue(new Error('network'));
        expect(await readEmployeeWithRetry(12, NO_PAUSE)).toEqual({ kind: 'failed' });
        expect(mocks.getByIds).toHaveBeenCalledTimes(3);
        mocks.getByIds.mockResolvedValue([employee]);
        expect(await readEmployeeWithRetry(12, NO_PAUSE)).toEqual({ kind: 'found', user: employee });
        expect(mocks.getByIds).toHaveBeenCalledTimes(4);
    });

    it('зависший user.get: по общему пределу — timeout, а следующее чтение шлёт новый запрос', async () => {
        vi.useFakeTimers();
        mocks.getByIds.mockImplementationOnce(never).mockResolvedValueOnce([employee]);
        const hung = readEmployeeWithRetry(12, { timeoutMs: 6000 });
        await vi.advanceTimersByTimeAsync(6000);
        expect(await hung).toEqual({ kind: 'timeout' });

        const next = readEmployeeWithRetry(12, { timeoutMs: 6000 });
        await vi.advanceTimersByTimeAsync(0);
        expect(await next).toEqual({ kind: 'found', user: employee });
        expect(mocks.getByIds).toHaveBeenCalledTimes(2);
    });

    it('после таймаута повторы не продолжаются в фоне', async () => {
        vi.useFakeTimers();
        mocks.getByIds.mockRejectedValue(new Error('network'));
        const read = readEmployeeWithRetry(12, { timeoutMs: 100, delayMs: 400 });
        await vi.advanceTimersByTimeAsync(100);
        expect(await read).toEqual({ kind: 'timeout' });
        await vi.advanceTimersByTimeAsync(5000);
        expect(mocks.getByIds).toHaveBeenCalledTimes(1);
    });
});
