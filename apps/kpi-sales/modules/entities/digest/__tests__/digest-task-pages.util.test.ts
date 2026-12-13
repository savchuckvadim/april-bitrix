import { describe, expect, it, vi } from 'vitest';
import type { DigestTaskRow, DigestTasksListRequest, DigestTasksListResponse } from '../model';
import { loadDigestTaskPages, type DigestTaskPagesState } from '../lib/digest-task-pages.util';

const row = (id: number): DigestTaskRow => ({
    id,
    title: `Задача ${id}`,
    url: `https://example.bitrix24.ru/company/personal/user/7/tasks/task/view/${id}/`,
    responsibleId: 7,
    createdAt: null,
    deadlineNow: null,
    deadlineAtStart: null,
    closedAt: null,
    closed: false,
    flags: { morning: false, morningNight: false, ever: true, movedAway: false, now: false, closed: false },
    everKind: 'addedCreated',
    nowKind: null,
    closedKind: null,
    crm: [],
});

/** Бэк с total задач, режет по page/pageSize. */
const fakeBackend = (total: number) =>
    vi.fn(async (dto: DigestTasksListRequest): Promise<DigestTasksListResponse> => {
        const page = dto.page ?? 1;
        const size = dto.pageSize ?? 50;
        const from = (page - 1) * size;
        const ids = Array.from({ length: Math.max(0, Math.min(size, total - from)) }, (_, i) => from + i + 1);
        return {
            rows: ids.map(row),
            total,
            page,
            pageSize: size,
            computedAt: '2026-12-11T12:00:00.000Z',
            dayStart: '2026-12-11T06:00:00.000Z',
            morningKnown: true,
            truncated: false,
        };
    });

const base = { domain: 'example.bitrix24.ru', date: '2026-12-11', userId: 7, metric: 'ever' as const };

describe('loadDigestTaskPages — страницы списка задач подряд', () => {
    it('грузит все страницы и отдаёт накопленное после каждой', async () => {
        const list = fakeBackend(250);
        const progress: DigestTaskPagesState[] = [];
        const result = await loadDigestTaskPages(list, base, {
            pageSize: 100,
            onProgress: state => progress.push(state),
        });
        expect(list).toHaveBeenCalledTimes(3);
        expect(list.mock.calls.map(([dto]) => dto.page)).toEqual([1, 2, 3]);
        expect(progress.map(state => state.rows.length)).toEqual([100, 200, 250]);
        expect(result).toMatchObject({ total: 250, done: true, capped: false });
        expect(result.rows).toHaveLength(250);
    });

    it('part и параметры запроса уходят в каждую страницу', async () => {
        const list = fakeBackend(10);
        await loadDigestTaskPages(list, { ...base, part: 'ever:movedAway' }, { pageSize: 100 });
        expect(list.mock.calls[0]![0]).toEqual({ ...base, part: 'ever:movedAway', page: 1, pageSize: 100 });
    });

    it('пустой список — один запрос, готово', async () => {
        const list = fakeBackend(0);
        const result = await loadDigestTaskPages(list, base);
        expect(list).toHaveBeenCalledTimes(1);
        expect(result).toMatchObject({ total: 0, done: true, rows: [] });
    });

    it('больше предела — останавливается и помечает capped', async () => {
        const list = fakeBackend(1000);
        const result = await loadDigestTaskPages(list, base, { pageSize: 100, maxRows: 300 });
        expect(list).toHaveBeenCalledTimes(3);
        expect(result).toMatchObject({ rows: expect.any(Array), done: true, capped: true, total: 1000 });
        expect(result.rows).toHaveLength(300);
    });

    it('экран закрыт — дальше не грузит и колбэк не зовёт', async () => {
        const list = fakeBackend(500);
        let cancelled = false;
        const onProgress = vi.fn(() => {
            cancelled = true;
        });
        await loadDigestTaskPages(list, base, {
            pageSize: 100,
            onProgress,
            isCancelled: () => cancelled,
        });
        expect(list).toHaveBeenCalledTimes(1);
        expect(onProgress).toHaveBeenCalledTimes(1);
    });

    it('ошибка запроса пробрасывается', async () => {
        const list = vi.fn(async () => {
            throw new Error('сбой');
        });
        await expect(loadDigestTaskPages(list, base)).rejects.toThrow('сбой');
    });
});
