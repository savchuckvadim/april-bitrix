import { portalAPI } from '@workspace/pbx';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ROUTE_EVENT } from '@/modules/processes/routes/types/router-type';
import { EventItemResultType } from '@/modules/widgets/EventItem/model/EventItemSlice';
import { cancelResultMenu } from '@/modules/widgets/EventItem/model/EventItemThunk';
import { APP_ERROR } from '../../../types/app/app-type';
import { setupStore } from '../../store';
import { createNextEvent, initial } from '../AppThunk';

const bitrix = vi.hoisted(() => ({ getTasks: vi.fn(), boot: vi.fn() }));

vi.mock('@/modules/app/lib/boot/boot-bitrix', () => ({
    bootBitrix: bitrix.boot,
}));
vi.mock('@/modules/app/lib/placement/opened-entities', () => ({
    getOpenedEntities: async () => ({
        company: { ID: 77, TITLE: 'Ромашка' },
        deal: null,
        task: null,
        placement: {
            placement: 'CRM_COMPANY_DETAIL_TAB',
            options: { ID: 77 },
        },
    }),
}));
vi.mock('@/modules/entities/EventServiceTask/api/task-groups-api', () => ({
    fetchTaskGroups: async () => ({ calls: 45, signals: [9] }),
}));
vi.mock('@/modules/features/Departament/api/department-api', () => ({
    fetchServiceDepartment: async () => [],
}));
vi.mock('@workspace/bitrix', () => ({
    Bitrix: { getService: () => ({ task: { getList: bitrix.getTasks } }) },
}));

const TASK = {
    id: '900',
    title: 'Обучение: сдача отчёта',
    description: '',
    groupId: '45',
    deadline: '2027-01-15T10:30:00+03:00',
    ufCrmTask: ['CO_77'],
};

describe('createNextEvent', () => {
    beforeEach(() => {
        vi.spyOn(portalAPI.endpoints.fetchPortal, 'initiate').mockReturnValue(
            (() => undefined) as never,
        );
        vi.spyOn(console, 'error').mockImplementation(() => undefined);
        bitrix.boot.mockReset().mockResolvedValue({
            domain: 'test.example.com',
            user: { ID: 7 },
            placement: {},
            isDetailTab: false,
        });
        bitrix.getTasks
            .mockReset()
            .mockResolvedValue({ result: { tasks: [TASK] } });
    });

    it('обычный запуск с задачами показывает список', async () => {
        const store = setupStore();
        await store.dispatch(initial());
        expect(store.getState().event.currentPage).toBe(ROUTE_EVENT.LIST);
        expect(store.getState().eventServiceTask.tasks).toHaveLength(1);
    });

    it('связи с Битриксом нет — ошибка, данные не запрашиваем', async () => {
        bitrix.boot.mockResolvedValue(null);
        const store = setupStore();
        await store.dispatch(initial());

        expect(store.getState().app.error).toBe(APP_ERROR.BITRIX);
        expect(bitrix.getTasks).not.toHaveBeenCalled();
    });

    it('«+ создать» открывает новую форму, хотя задачи есть', async () => {
        const store = setupStore();
        await store.dispatch(initial());
        await store.dispatch(createNextEvent());

        const state = store.getState();
        expect(state.app.initialized).toBe(true);
        expect(state.app.bitrix.company.ID).toBe(77);
        expect(state.event.currentPage).toBe(ROUTE_EVENT.ITEM);
        expect(state.eventItemMenu.type).toBe(EventItemResultType.NEW);
        expect(state.eventTask.current).toBeNull();

        store.dispatch(cancelResultMenu());
        expect(store.getState().event.currentPage).toBe(ROUTE_EVENT.LIST);
        expect(store.getState().eventServiceTask.tasks).toHaveLength(1);
    });

    it('перезапуск не удался — «Повторить» ведёт в список, а не на «Готово»', async () => {
        const store = setupStore();
        await store.dispatch(initial());
        bitrix.boot.mockRejectedValueOnce(new Error('нет связи'));
        await store.dispatch(createNextEvent());

        expect(store.getState().app.error).not.toBeNull();
        expect(store.getState().event.currentPage).toBe(ROUTE_EVENT.LIST);
    });
});
