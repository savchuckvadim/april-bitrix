/** `BitrixBaseApi.selectUser()`: штатное окно выбора сотрудника. */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { BitrixBaseApi } from '../bitrix-base-api';

interface FrameState {
    bx: { dialog: { selectUser: () => Promise<unknown> } };
    inFrame: boolean;
}

const createApi = (selectUser?: () => Promise<unknown>) => {
    const api = new BitrixBaseApi({ sendMessageAdminError: async () => {} });
    if (selectUser) {
        const state = api as unknown as FrameState;
        state.bx = { dialog: { selectUser } };
        state.inFrame = true;
    }
    return api;
};

const PETROV = { id: '77', name: 'Пётр Петров', position: 'Менеджер ОС', photo: '', url: '', sub: false, sup: false };

describe('BitrixBaseApi.selectUser', () => {
    afterEach(() => {
        vi.restoreAllMocks();
    });

    it('вне фрейма → null: окна там нет', async () => {
        expect(await createApi().selectUser()).toBeNull();
    });

    it('выбран сотрудник → id числом, имя и должность', async () => {
        expect(await createApi(async () => PETROV).selectUser()).toEqual({
            id: 77,
            name: 'Пётр Петров',
            position: 'Менеджер ОС',
        });
    });

    it('портал ответил списком из одного → тот же сотрудник', async () => {
        expect(await createApi(async () => [PETROV]).selectUser()).toMatchObject({ id: 77 });
    });

    it('без имени и должности → подпись по id', async () => {
        expect(await createApi(async () => ({ id: 5 })).selectUser()).toEqual({
            id: 5,
            name: 'Сотрудник № 5',
            position: '',
        });
    });

    it.each([
        ['никого не выбрали', null],
        ['пустой список', []],
        ['нет id', { name: 'Без id' }],
    ])('%s → null', async (_label, answer) => {
        expect(await createApi(async () => answer).selectUser()).toBeNull();
    });

    it('портал отказал → null, наружу ошибка не летит', async () => {
        vi.spyOn(console, 'warn').mockImplementation(() => undefined);
        const api = createApi(async () => {
            throw new Error('нет доступа');
        });
        expect(await api.selectUser()).toBeNull();
    });
});
