import { describe, expect, it } from 'vitest';
import { appActions, appReducer } from '../../model/AppSlice';
import { fullFlowEntryAction } from '../full-flow-entry.util';

describe('вход в полный поток заканчивает экспресс-счёт', () => {
    it('экспресс идёт — флаг снимается', () => {
        const started = appReducer(undefined, appActions.expressInvoiceStarted());
        const action = fullFlowEntryAction(started.expressInvoice);
        expect(action?.type).toBe(appActions.expressInvoiceEnded.type);
        expect(appReducer(started, action!).expressInvoice).toBe(false);
    });

    it('экспресса нет — ничего не делается', () => {
        expect(fullFlowEntryAction(false)).toBeNull();
    });
});
