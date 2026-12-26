import { describe, expect, it } from 'vitest';
import { appActions, appReducer } from '../AppSlice';

const initial = appReducer(undefined, { type: '@@init' });

describe('флаг экспресс-счёта в сторе', () => {
    it('по умолчанию снят', () => {
        expect(initial.expressInvoice).toBe(false);
    });

    it('плитка ставит, первый счёт или полный поток снимает', () => {
        const started = appReducer(initial, appActions.expressInvoiceStarted());
        expect(started.expressInvoice).toBe(true);
        expect(appReducer(started, appActions.expressInvoiceEnded()).expressInvoice).toBe(false);
    });

    it('переинициализация приложения снимает флаг', () => {
        const started = appReducer(initial, appActions.expressInvoiceStarted());
        const reinit = appReducer(
            started,
            appActions.setAppData({
                domain: 'april-garant.bitrix24.ru',
                user: { ID: '1' } as never,
                deal: null,
                company: null,
                dealId: 1,
            }),
        );
        expect(reinit.expressInvoice).toBe(false);
    });
});
