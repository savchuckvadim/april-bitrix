import { beforeEach, describe, expect, it, vi } from 'vitest';
import { appActions } from '@/modules/app/model/AppSlice';
import type { RootState } from '@/modules/app/model/store';
import { updateClientChoice, updateCompanyChoice } from '../ClientCardThunk';

const api = vi.hoisted(() => ({ update: vi.fn(), syncInn: vi.fn(() => ({ type: 'inn/sync' })) }));
vi.mock('@workspace/bitrix', async importOriginal => ({
    ...(await importOriginal<typeof import('@workspace/bitrix')>()),
    Bitrix: { getService: () => ({ company: { update: api.update } }) },
}));
vi.mock('@/modules/entities/client-inn', () => ({ syncCurrentInn: api.syncInn }));

const field = (code: string, items: { code: string; bitrixId: number }[]) => ({
    code,
    bitrixId: code.toUpperCase(),
    items,
});
const state = {
    app: { bitrix: { company: { ID: 7, UF_CRM_OP_CATEGORY: '41', UF_CRM_OP_CLIENT_TYPE: '31' } } },
    portal: {
        current: {
            company: {
                bitrixfields: [
                    field('op_category', [
                        { code: 'good', bitrixId: 41 },
                        { code: 'bad', bitrixId: 42 },
                    ]),
                    field('op_client_type', [
                        { code: 'commerc', bitrixId: 31 },
                        { code: 'state', bitrixId: 32 },
                    ]),
                ],
            },
        },
    },
} as unknown as RootState;

const run = (thunk: ReturnType<typeof updateCompanyChoice>) => {
    const dispatch = vi.fn();
    return thunk(dispatch, () => state, undefined).then(isSaved => ({ isSaved, dispatch }));
};

beforeEach(() => {
    api.update.mockReset().mockResolvedValue({ result: true });
    api.syncInn.mockClear();
});

describe('поле-список компании', () => {
    it('выбор виден сразу и записан в компанию; ИНН не трогаем', async () => {
        const { isSaved, dispatch } = await run(updateCompanyChoice('op_category', 'bad'));
        expect(isSaved).toBe(true);
        expect(api.update).toHaveBeenCalledWith(7, { UF_CRM_OP_CATEGORY: 42 });
        expect(dispatch.mock.calls).toEqual([[appActions.patchCompany({ UF_CRM_OP_CATEGORY: 42 })]]);
        expect(api.syncInn).not.toHaveBeenCalled();
    });

    it('Битрикс отказал: на экран возвращается прежнее значение', async () => {
        vi.spyOn(console, 'error').mockImplementation(() => undefined);
        api.update.mockRejectedValue(new Error('Access denied'));
        const { isSaved, dispatch } = await run(updateCompanyChoice('op_category', 'bad'));
        expect(isSaved).toBe(false);
        expect(dispatch).toHaveBeenLastCalledWith(appActions.patchCompany({ UF_CRM_OP_CATEGORY: '41' }));
    });

    it('тип клиента выравнивает ИНН, откуда бы его ни выбрали', async () => {
        await run(updateCompanyChoice('op_client_type', 'state'));
        await run(updateClientChoice('clientType', 'state'));
        expect(api.update).toHaveBeenCalledTimes(2);
        expect(api.syncInn).toHaveBeenCalledTimes(2);
    });

    it('поля или варианта на портале нет: записи нет', async () => {
        const { isSaved } = await run(updateCompanyChoice('op_concurents', 'any'));
        expect(isSaved).toBe(false);
        expect(api.update).not.toHaveBeenCalled();
    });
});
