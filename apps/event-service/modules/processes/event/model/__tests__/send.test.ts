import { beforeEach, describe, expect, it, vi } from 'vitest';
import { setupStore } from '@/modules/app/model/store';
import { APP_DISPLAY_MODE } from '@/modules/app/types/app/app-type';
import { appActions } from '@/modules/app/model/slice/AppSlice';
import { eventPlanServiceActions } from '@/modules/entities/EventPlan';
import { EV_PLAN_SERVICE_PROP } from '@/modules/entities/EventPlan/type/event-plan-service-type';
import { eventReportActions } from '@/modules/entities/EventReport';
import { ROUTE_EVENT } from '@/modules/processes/routes/types/router-type';
import { EventItemResultType } from '@/modules/widgets/EventItem/model/EventItemSlice';
import { getResultMenu } from '@/modules/widgets/EventItem/model/EventItemThunk';
import { send } from '../EventThunk';

const callEventHandle = vi.hoisted(() => vi.fn());

vi.mock('@workspace/nest-event-service-api', () => ({
    getEventServiceCalling: () => ({ callEventHandle }),
    customAxios: vi.fn(),
    configureBaseURL: vi.fn(),
}));

type AppData = Parameters<typeof appActions.setAppData>[0];

const openFilledForm = async () => {
    const store = setupStore();
    store.dispatch(
        appActions.setAppData({
            domain: 'test.example.com',
            user: { ID: 7 },
            company: { ID: 77, TITLE: 'Ромашка' },
            deal: null,
            task: null,
            placement: {
                placement: 'CRM_COMPANY_DETAIL_TAB',
                options: { ID: 77 },
            },
            display: { mode: APP_DISPLAY_MODE.PUBLIC, isDetailTab: false },
        } as unknown as AppData),
    );
    await store.dispatch(getResultMenu(EventItemResultType.NEW, null));
    store.dispatch(eventReportActions.setComment('Поговорили'));
    store.dispatch(
        eventPlanServiceActions.setPlanProp({
            name: EV_PLAN_SERVICE_PROP.NAME,
            value: 'Показать новое',
        }),
    );
    return store;
};

describe('send', () => {
    beforeEach(() => {
        callEventHandle.mockReset();
        vi.spyOn(console, 'error').mockImplementation(() => undefined);
    });

    it('два нажатия подряд — один отчёт', async () => {
        let accept: () => void;
        callEventHandle.mockReturnValue(
            new Promise<void>(resolve => {
                accept = resolve;
            }),
        );
        const store = await openFilledForm();

        const first = store.dispatch(send());
        const second = store.dispatch(send());
        expect(store.getState().event.isSending).toBe(true);
        expect(store.getState().event.currentPage).toBe(ROUTE_EVENT.ITEM);

        accept();
        await Promise.all([first, second]);
        expect(callEventHandle).toHaveBeenCalledTimes(1);
    });

    it('бэк принял: форма очищена, открыт экран «Готово»', async () => {
        callEventHandle.mockResolvedValue(undefined);
        const store = await openFilledForm();

        await store.dispatch(send());

        const state = store.getState();
        expect(state.event.currentPage).toBe(ROUTE_EVENT.FINISH);
        expect(state.event.isSending).toBe(false);
        expect(state.eventReport.report.comment).toBe('');
        expect(state.eventPlanService.name).toBe('');
        expect(state.eventItemMenu.type).toBeNull();
    });

    it('ошибка: введённое на месте, видна причина, можно повторить', async () => {
        callEventHandle.mockRejectedValueOnce(new Error('Network Error'));
        const store = await openFilledForm();

        await store.dispatch(send());

        const failed = store.getState();
        expect(failed.event.currentPage).toBe(ROUTE_EVENT.ITEM);
        expect(failed.event.isSending).toBe(false);
        expect(failed.event.sendError).toContain('Отчёт не отправлен');
        expect(failed.event.sendError).not.toContain('Network');
        expect(failed.eventReport.report.comment).toBe('Поговорили');
        expect(failed.eventPlanService.name).toBe('Показать новое');

        callEventHandle.mockResolvedValueOnce(undefined);
        await store.dispatch(send());
        expect(store.getState().event.currentPage).toBe(ROUTE_EVENT.FINISH);
        expect(store.getState().event.sendError).toBe('');
    });

    it('повтор после сбоя идёт с тем же номером, новая форма — с новым', async () => {
        const sentIds = () =>
            callEventHandle.mock.calls.map(([body]) => body.operationId);
        callEventHandle.mockRejectedValueOnce(new Error('Network Error'));
        callEventHandle.mockResolvedValue(undefined);
        const store = await openFilledForm();

        await store.dispatch(send());
        await store.dispatch(send());

        const [first, second] = sentIds();
        expect(first).toMatch(/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/);
        expect(second).toBe(first);
        expect(store.getState().event.operationId).toBe('');

        const next = await openFilledForm();
        await next.dispatch(send());
        expect(sentIds()[2]).toHaveLength(36);
        expect(sentIds()[2]).not.toBe(first);
    });

    it('не заполнен комментарий — на бэк ничего не уходит', async () => {
        const store = await openFilledForm();
        store.dispatch(eventReportActions.setComment(''));

        await store.dispatch(send());

        expect(callEventHandle).not.toHaveBeenCalled();
        expect(store.getState().event.errors.isError).toBe(true);
    });
});
