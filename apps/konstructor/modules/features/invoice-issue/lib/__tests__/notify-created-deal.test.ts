import { beforeEach, describe, expect, it, vi } from 'vitest';
import { notifyCreatedDeal, notifyIssueFailedAfterLeave } from '../notify-issued';

const mocks = vi.hoisted(() => ({ error: vi.fn(), warning: vi.fn(), success: vi.fn() }));
vi.mock('sonner', () => ({ toast: mocks }));

beforeEach(() => {
    vi.clearAllMocks();
});

describe('тост о записи в сделку, созданную формой счёта', () => {
    it('слепок не сохранился — тоста нет: форма пишет слепок сама и говорит об этом одна', () => {
        notifyCreatedDeal({
            status: 'error',
            error: 'Сделка записана, предложение не сохранилось: сеть',
            isBuildNotSaved: true,
            warnings: [],
        });
        expect(mocks.error).not.toHaveBeenCalled();
    });

    it('поля не легли в сделку — тост со сбоем', () => {
        notifyCreatedDeal({ status: 'error', error: 'запись полей не удалась', isBuildNotSaved: false, warnings: [] });
        expect(mocks.error).toHaveBeenCalledWith(
            'Сделка создана, запись в неё не закончилась',
            expect.objectContaining({ description: 'запись полей не удалась' }),
        );
    });

    it('незаписанные поля — предупреждение', () => {
        notifyCreatedDeal({
            status: 'done',
            error: null,
            isBuildNotSaved: false,
            warnings: [{ field: 'ИНН', problem: 'нет поля', fix: 'заведите поле' }],
        });
        expect(mocks.warning).toHaveBeenCalledWith('Не записано в созданную сделку: 1', expect.anything());
    });
});

describe('отказ после ухода с формы', () => {
    it('правки уже в сделке — заголовок об этом, причина в описании', () => {
        notifyIssueFailedAfterLeave({ error: 'Network Error', isBuildCommitted: true });
        expect(mocks.error).toHaveBeenCalledWith(
            'Правки сохранены, счёт не выставлен',
            expect.objectContaining({ description: 'Network Error' }),
        );
    });

    it('правки не записаны — просто «Счёт не выставлен»', () => {
        notifyIssueFailedAfterLeave({ error: 'Сборка не сохранена: сеть. Счёт не выставлен', isBuildCommitted: false });
        expect(mocks.error).toHaveBeenCalledWith('Счёт не выставлен', expect.objectContaining({ description: expect.any(String) }));
    });
});
