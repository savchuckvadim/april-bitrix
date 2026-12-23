import { describe, expect, it } from 'vitest';
import {
    askReload,
    cancelReload,
    confirmReload,
    RELOAD_CONFIRM_CLOSED,
} from '../kpi-task-store-confirm';

/* Перечитка ставится только после подтверждения в окне на странице. */

describe('подтверждение перечитки', () => {
    it('кнопка только открывает подтверждение — перечитки ещё нет', () => {
        const asking = askReload('full');
        expect(asking).toEqual({ asking: 'full' });
    });

    it('«Перечитать» в окне — окно закрывается, ставится та перечитка, о которой спрашивали', () => {
        expect(confirmReload(askReload('open'))).toEqual({
            next: RELOAD_CONFIRM_CLOSED,
            run: 'open',
        });
        expect(confirmReload(askReload('full')).run).toBe('full');
    });

    it('«Отмена» — ничего не ставится', () => {
        const cancelled = cancelReload();
        expect(cancelled).toEqual(RELOAD_CONFIRM_CLOSED);
        expect(confirmReload(cancelled).run).toBeNull();
    });
});
