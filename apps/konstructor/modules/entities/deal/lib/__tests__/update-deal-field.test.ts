import { beforeEach, describe, expect, it, vi } from 'vitest';

const { updateDeal } = vi.hoisted(() => ({ updateDeal: vi.fn(async () => undefined) }));

vi.mock('../service/deal-update.service', () => ({ updateDeal }));
vi.mock('@bitrix/index', () => ({ Bitrix: { getService: vi.fn() } }));

import { updateDealField } from '../../model/DealThunk';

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

const run = (fieldCode: string) =>
    updateDealField({ dealId: 38344, value: 'client@example.ru', fieldCode })(
        vi.fn(),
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

    it('поля нет на портале — отказ «Field not found», в Битрикс ничего не уходит', async () => {
        const action = await run('no_such_field');

        expect(updateDealField.rejected.match(action)).toBe(true);
        expect(action.payload).toBe('Field not found');
        expect(updateDeal).not.toHaveBeenCalled();
    });
});
