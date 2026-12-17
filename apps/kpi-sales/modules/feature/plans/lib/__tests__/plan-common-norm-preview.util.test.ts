import { describe, expect, it, vi } from 'vitest';
import type { PlanCommonNormPreview } from '../../model/plans-by-day.types';
import { createRequestSequence } from '../plan-calendar-load.util';
import { loadCommonNormPreview } from '../plan-common-norm-preview.util';
import { PLAN_COMMON_NORM_TEXT } from '../plan-norms-now.texts';

/*
 * Предпросмотр «что сделает общая норма»: без сессии, с неполной датой
 * или с «всегда» — без запроса; ответ на прежнюю дату (сменили, пока
 * шёл) не пишется; отказ сервера (403, 409, 400) — его текстом.
 */

const SCOPE = { domain: 'alfacentr.bitrix24.ru', requesterUserId: '447' };

const preview = (validFrom: string): PlanCommonNormPreview => ({
    validFrom,
    replaced: [],
    othersReplaced: 0,
    staysPersonal: [],
    newPlanUserIds: [],
});

const sink = () => ({
    setPreview: vi.fn(),
    setStatus: vi.fn(),
    setError: vi.fn(),
});

/** Ошибка axios с ответом сервера. */
const serverError = (status: number, message: string) =>
    Object.assign(new Error(`Request failed with status code ${status}`), {
        response: { status, data: { message } },
    });

describe('загрузка предпросмотра', () => {
    it('ответ — в форму, статус «готово», прежняя ошибка снята', async () => {
        const out = sink();
        const fetch = vi.fn().mockResolvedValue(preview('2026-12-01'));

        await loadCommonNormPreview(
            { scope: SCOPE, code: 'p', validFrom: '2026-12-01' },
            fetch,
            createRequestSequence(),
            out,
        );

        expect(fetch).toHaveBeenCalledWith(SCOPE, 'p', '2026-12-01');
        expect(out.setStatus.mock.calls).toEqual([['loading'], ['ready']]);
        expect(out.setPreview).toHaveBeenCalledWith(preview('2026-12-01'));
        expect(out.setError).toHaveBeenCalledWith(null);
    });

    it('нет сессии, дата неполная или «всегда» — без запроса, пусто', async () => {
        const fetch = vi.fn();
        const out = sink();

        for (const request of [
            { scope: null, code: 'p', validFrom: '2026-12-01' },
            { scope: SCOPE, code: 'p', validFrom: '2026-12' },
            { scope: SCOPE, code: 'p', validFrom: '2000-01-01' },
        ]) {
            await loadCommonNormPreview(
                request,
                fetch,
                createRequestSequence(),
                out,
            );
        }

        expect(fetch).not.toHaveBeenCalled();
        expect(out.setStatus).toHaveBeenCalledWith('idle');
        expect(out.setPreview).toHaveBeenCalledWith(null);
    });

    it('сменили дату, пока шёл запрос, — прежний ответ не пишется', async () => {
        const out = sink();
        const sequence = createRequestSequence();
        let resolveOld: (value: PlanCommonNormPreview) => void = () => {};
        const fetch = vi
            .fn()
            .mockReturnValueOnce(
                new Promise<PlanCommonNormPreview>(resolve => {
                    resolveOld = resolve;
                }),
            )
            .mockResolvedValueOnce(preview('2026-11-01'));

        const old = loadCommonNormPreview(
            { scope: SCOPE, code: 'p', validFrom: '2026-12-01' },
            fetch,
            sequence,
            out,
        );
        await loadCommonNormPreview(
            { scope: SCOPE, code: 'p', validFrom: '2026-11-01' },
            fetch,
            sequence,
            out,
        );
        resolveOld(preview('2026-12-01'));
        await old;

        expect(out.setPreview.mock.calls).toEqual([[preview('2026-11-01')]]);
    });

    it('сервер не ответил — статус «ошибка», пусто, общий текст', async () => {
        const out = sink();

        await loadCommonNormPreview(
            { scope: SCOPE, code: 'p', validFrom: '2026-12-01' },
            vi.fn().mockRejectedValue(new Error('Network Error')),
            createRequestSequence(),
            out,
        );

        expect(out.setStatus).toHaveBeenLastCalledWith('error');
        expect(out.setPreview).toHaveBeenCalledWith(null);
        expect(out.setError).toHaveBeenLastCalledWith(
            PLAN_COMMON_NORM_TEXT.previewFailed,
        );
    });

    it('отказ сервера (403, 409, 400) — его текст по-русски, а не общее «не удалось»', async () => {
        const reasons = [
            serverError(403, 'Норму «для всех» задаёт тот, кто видит всех'),
            serverError(409, 'На портале планы по дням выключены'),
            serverError(400, 'Выберите конкретную дату'),
        ];
        for (const reason of reasons) {
            const out = sink();
            await loadCommonNormPreview(
                { scope: SCOPE, code: 'p', validFrom: '2026-12-01' },
                vi.fn().mockRejectedValue(reason),
                createRequestSequence(),
                out,
            );
            expect(out.setError).toHaveBeenLastCalledWith(
                reason.response.data.message,
            );
        }
    });
});
