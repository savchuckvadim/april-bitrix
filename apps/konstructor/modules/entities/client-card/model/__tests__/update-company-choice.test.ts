import { beforeEach, describe, expect, it, vi } from 'vitest';
import { appActions } from '@/modules/app/model/AppSlice';
import type { AppDispatch, AppThunk, RootState } from '@/modules/app/model/store';
import { settleCompanyChoices, updateClientChoice, updateCompanyChoice } from '../ClientCardThunk';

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

/** Выполнить thunk вместе с вложенными; `actions` — что дошло до стора. */
const run = async <T>(thunk: AppThunk<Promise<T>>) => {
    const actions: unknown[] = [];
    const dispatch = ((action: unknown) => {
        if (typeof action === 'function') return action(dispatch, () => state, undefined);
        actions.push(action);
        return action;
    }) as AppDispatch;
    return { outcome: await dispatch(thunk), actions };
};

beforeEach(() => {
    api.update.mockReset().mockResolvedValue({ result: true });
    api.syncInn.mockClear();
});

describe('поле-список компании', () => {
    it('выбор виден сразу и записан в компанию; ИНН не трогаем', async () => {
        const { outcome, actions } = await run(updateCompanyChoice('op_category', 'bad'));
        expect(outcome).toBe('saved');
        expect(api.update).toHaveBeenCalledWith(7, { UF_CRM_OP_CATEGORY: 42 });
        expect(actions).toEqual([appActions.patchCompany({ UF_CRM_OP_CATEGORY: 42 })]);
        expect(api.syncInn).not.toHaveBeenCalled();
    });

    it.each([
        ['прав на компанию нет', 'Access denied', 'denied'],
        ['сбой связи', 'network error', 'failed'],
    ])('%s: на экран возвращается прежнее значение, причина названа', async (_case, message, expected) => {
        vi.spyOn(console, 'error').mockImplementation(() => undefined);
        api.update.mockRejectedValue(new Error(message));
        const { outcome, actions } = await run(updateCompanyChoice('op_category', 'bad'));
        expect(outcome).toBe(expected);
        expect(actions.at(-1)).toEqual(appActions.patchCompany({ UF_CRM_OP_CATEGORY: '41' }));
        expect((await run(updateClientChoice('clientType', 'state'))).outcome).toBe(false);
    });

    it('документ дожидается выбора, который ещё пишется', async () => {
        let finish: () => void = () => undefined;
        api.update.mockReturnValue(
            new Promise<void>(resolve => {
                finish = resolve;
            }),
        );
        const saving = run(updateCompanyChoice('op_category', 'bad'));
        const waited = vi.fn();
        const waiting = settleCompanyChoices().then(waited);
        await new Promise(resolve => setTimeout(resolve, 0));
        expect(waited).not.toHaveBeenCalled();
        finish();
        await Promise.all([saving, waiting]);
        expect(waited).toHaveBeenCalled();
    });

    it('тип клиента выравнивает ИНН, откуда бы его ни выбрали', async () => {
        await run(updateCompanyChoice('op_client_type', 'state'));
        expect((await run(updateClientChoice('clientType', 'state'))).outcome).toBe(true);
        expect(api.update).toHaveBeenCalledTimes(2);
        expect(api.syncInn).toHaveBeenCalledTimes(2);
    });

    it('поля или варианта на портале нет: записи нет', async () => {
        const { outcome } = await run(updateCompanyChoice('op_concurents', 'any'));
        expect(outcome).toBe('failed');
        expect(api.update).not.toHaveBeenCalled();
    });
});
