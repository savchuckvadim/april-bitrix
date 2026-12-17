import { describe, expect, it, vi } from 'vitest';
import type { PlanCommonNormPreview } from '../../model/plans-by-day.types';
import { createRequestSequence } from '../plan-calendar-load.util';
import { loadCommonNormPreview } from '../plan-common-norm-preview.util';

/*
 * Предпросмотр «кого заменит»: без сессии или с неполной датой — без
 * запроса; ответ на прежнюю дату (сменили, пока шёл) не пишется.
 */

const SCOPE = { domain: 'alfacentr.bitrix24.ru', requesterUserId: '447' };

const preview = (validFrom: string): PlanCommonNormPreview => ({
    validFrom,
    replaced: [],
    othersReplaced: 0,
});

const sink = () => ({ setPreview: vi.fn(), setStatus: vi.fn() });

describe('загрузка предпросмотра', () => {
    it('ответ — в форму, статус «готово»', async () => {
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
    });

    it('нет сессии или дата неполная — без запроса, пусто', async () => {
        const fetch = vi.fn();
        const out = sink();

        await loadCommonNormPreview(
            { scope: null, code: 'p', validFrom: '2026-12-01' },
            fetch,
            createRequestSequence(),
            out,
        );
        await loadCommonNormPreview(
            { scope: SCOPE, code: 'p', validFrom: '2026-12' },
            fetch,
            createRequestSequence(),
            out,
        );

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

    it('сервер не ответил — статус «ошибка», пусто', async () => {
        const out = sink();

        await loadCommonNormPreview(
            { scope: SCOPE, code: 'p', validFrom: '2026-12-01' },
            vi.fn().mockRejectedValue(new Error('сеть')),
            createRequestSequence(),
            out,
        );

        expect(out.setStatus).toHaveBeenLastCalledWith('error');
        expect(out.setPreview).toHaveBeenCalledWith(null);
    });
});
