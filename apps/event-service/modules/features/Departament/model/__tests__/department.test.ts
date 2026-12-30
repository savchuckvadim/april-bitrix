import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { BXUser } from '@workspace/bx';
import { setupStore } from '@/modules/app/model/store';
import { getDepartment, loadOutsideParticipants } from '../DepartmentThunk';

const customAxios = vi.hoisted(() => vi.fn());
const getByIds = vi.hoisted(() => vi.fn());

vi.mock('@workspace/nest-event-service-api', () => ({
    customAxios,
    configureBaseURL: vi.fn(),
    getEventServiceCalling: vi.fn(),
}));
vi.mock('@workspace/bitrix', async importOriginal => ({
    ...(await importOriginal<object>()),
    Bitrix: { getService: () => ({ user: { getByIds } }) },
}));

const DOMAIN = 'test.example.com';
const person = (ID: number, NAME: string) => ({ ID, NAME }) as BXUser;
const ME = person(7, 'Анна');
const COLLEAGUE = person(8, 'Пётр');
const HEAD = person(1, 'Мария');

const openWithDepartment = async (allUsers: BXUser[]) => {
    customAxios.mockResolvedValue({ department: { allUsers } });
    const store = setupStore();
    await store.dispatch(getDepartment(DOMAIN, ME));
    return store;
};

const names = (store: ReturnType<typeof setupStore>) =>
    store.getState().department.users.map(user => user.NAME);

describe('участники плана', () => {
    beforeEach(() => {
        customAxios.mockReset();
        getByIds.mockReset();
        vi.stubGlobal('localStorage', {
            getItem: () => null,
            setItem: () => undefined,
        });
        vi.spyOn(console, 'error').mockImplementation(() => undefined);
    });

    it('руководитель не из отдела — его имя приходит из Битрикса', async () => {
        const store = await openWithDepartment([ME, COLLEAGUE]);
        expect(getByIds).not.toHaveBeenCalled();

        getByIds.mockResolvedValue([HEAD]);
        await store.dispatch(loadOutsideParticipants());

        expect(getByIds).toHaveBeenCalledWith([1]);
        expect(names(store)).toEqual(['Анна', 'Пётр', 'Мария']);
        expect(store.getState().department.notice).toBe('');
    });

    it('все участники в отделе — лишнего запроса нет', async () => {
        const store = await openWithDepartment([ME, HEAD]);

        await store.dispatch(loadOutsideParticipants());

        expect(getByIds).not.toHaveBeenCalled();
        expect(names(store)).toEqual(['Анна', 'Мария']);
    });

    it('отдел сервиса не выбран: сказано почему, себя выбрать можно', async () => {
        const store = await openWithDepartment([]);

        const { department } = store.getState();
        expect(department.notice).toContain('не выбран отдел сервиса');
        expect(department.responsible).toEqual(ME);
        expect(department.createdBy).toEqual({ ID: 1 });
        expect(names(store)).toEqual(['Анна']);
    });

    it('имена не загрузились — форма работает дальше', async () => {
        const store = await openWithDepartment([ME]);
        getByIds.mockRejectedValue(new Error('Network Error'));

        await store.dispatch(loadOutsideParticipants());

        expect(names(store)).toEqual(['Анна']);
    });

    it('сбой загрузки виден, повторный запуск его снимает', async () => {
        customAxios.mockRejectedValueOnce(new Error('Network Error'));
        const store = setupStore();
        await store.dispatch(getDepartment(DOMAIN, ME));
        expect(store.getState().department.notice).toContain('не загрузился');

        customAxios.mockResolvedValue({ department: { allUsers: [ME] } });
        await store.dispatch(getDepartment(DOMAIN, ME));
        expect(store.getState().department.notice).toBe('');
        expect(names(store)).toEqual(['Анна']);
    });
});
