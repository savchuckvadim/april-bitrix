import { beforeEach, describe, expect, it, vi } from 'vitest';

const { updateDeal } = vi.hoisted(() => ({ updateDeal: vi.fn(async () => undefined) }));

vi.mock('../../lib/service/deal-update.service', () => ({ updateDeal }));

import { errorHandler } from '@/modules/app/lib/error-handler';
import { appActions } from '@/modules/app/model/AppSlice';
import { dealReducer } from '../DealSlice';
import { updateDealField } from '../DealThunk';

/** Слепок портала: bitrixId поля сделки — без префикса, как на проде. */
const stateWithFields = {
    app: { bitrix: { deal: null } },
    portal: {
        current: {
            bitrixDeal: {
                bitrixfields: [{ code: 'garant_client_email', bitrixId: 'GARANT_CLIENT_EMAIL', items: [] }],
            },
        },
    },
};

const run = (fieldCode: string, dispatch = vi.fn()) =>
    updateDealField({ dealId: 38344, value: 'client@example.ru', fieldCode })(
        dispatch,
        () => stateWithFields as never,
        undefined,
    );

describe('updateDealField', () => {
    beforeEach(() => updateDeal.mockClear());

    it('пишет поле сделки полным ключом UF_CRM_<bitrixId>', async () => {
        const action = await run('garant_client_email');

        expect(updateDealField.fulfilled.match(action)).toBe(true);
        expect(updateDeal).toHaveBeenCalledWith(38344, 'UF_CRM_GARANT_CLIENT_EMAIL', 'client@example.ru');
    });

    it('после записи правит сделку в сторе тем же ключом и значением', async () => {
        const dispatch = vi.fn();
        await run('garant_client_email', dispatch);

        expect(dispatch).toHaveBeenCalledWith(
            appActions.patchDeal({ UF_CRM_GARANT_CLIENT_EMAIL: 'client@example.ru' }),
        );
    });

    it('поля нет на портале — отказ «Field not found», в Битрикс и в стор ничего не уходит', async () => {
        const dispatch = vi.fn();
        const action = await run('no_such_field', dispatch);

        expect(updateDealField.rejected.match(action)).toBe(true);
        expect(action.payload).toBe('Field not found');
        expect(updateDeal).not.toHaveBeenCalled();
        expect(dispatch).not.toHaveBeenCalledWith(expect.objectContaining({ type: appActions.patchDeal.type }));
    });

    it('запись в Битрикс упала — стор не правится, ошибка в отказе', async () => {
        updateDeal.mockRejectedValueOnce(new Error('crm.deal.update: отказ'));
        const dispatch = vi.fn();
        const action = await run('garant_client_email', dispatch);

        expect(updateDealField.rejected.match(action)).toBe(true);
        expect(action.payload).toBe('crm.deal.update: отказ');
        expect(dispatch).not.toHaveBeenCalledWith(expect.objectContaining({ type: appActions.patchDeal.type }));
    });

    it.each(['Network Error', 'Request failed with status code 500'])(
        'сбой «%s» остаётся в состоянии поля, экран ошибки вместо конструктора не выходит',
        async message => {
            updateDeal.mockRejectedValueOnce(new Error(message));
            const onCritical = vi.fn();
            const unsubscribe = errorHandler.subscribeToCriticalErrors(onCritical);

            const state = dealReducer(undefined, await run('garant_client_email'));
            unsubscribe();

            expect(state.error).toBe(message);
            expect(state.isUpdating).toBe(false);
            expect(onCritical).not.toHaveBeenCalled();
        },
    );
});
