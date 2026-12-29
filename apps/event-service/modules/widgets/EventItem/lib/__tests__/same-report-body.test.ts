import type { BXTask, BXUser } from '@workspace/bx';
import { describe, expect, it } from 'vitest';
import { appActions } from '@/modules/app/model/slice/AppSlice';
import { type AppStore, setupStore } from '@/modules/app/model/store';
import { APP_DISPLAY_MODE } from '@/modules/app/types/app/app-type';
import {
    toPlanDate,
    withDay,
} from '@/modules/entities/EventPlan/lib/plan-date';
import { changePlanEventType } from '@/modules/entities/EventPlan/model/EventPlanServiceThunk';
import { EV_PLAN_SERVICE_PROP } from '@/modules/entities/EventPlan/type/event-plan-service-type';
import { toEventTasks } from '@/modules/entities/EventServiceTask/lib/service-tasks';
import { eventCommunicationActions } from '@/modules/features/Communication';
import {
    COMMUNICATION_INITIATIVE,
    COMMUNICATION_TYPE,
    EV_COMMUNICATION_STATE_PARTS,
} from '@/modules/features/Communication/type/communications-type';
import { departmentActions } from '@/modules/features/Departament';
import { buildReportBody } from '@/modules/processes/event/lib/report-body';
import { EV_TARGET } from '@/modules/processes/event/types/ev-process-type';
import { EventItemResultType } from '../../model/EventItemSlice';
import { getResultMenu } from '../../model/EventItemThunk';

const { TYPE, INITIATIVE } = EV_COMMUNICATION_STATE_PARTS;
const { setCurrent, setValue } = eventCommunicationActions;
const { DATE } = EV_PLAN_SERVICE_PROP;
const NOW = new Date(2026, 11, 29, 12, 0);
const ME = { ID: 7, NAME: 'Анна', LAST_NAME: 'Белова' } as BXUser;

const openForm = async (): Promise<AppStore> => {
    const store = setupStore();
    const [task] = toEventTasks(
        [
            {
                id: 900,
                title: 'Обучение: сдача отчёта',
                groupId: 45,
                deadline: '2027-01-10T10:30:00+03:00',
            } as unknown as BXTask,
        ],
        store.getState().eventPlanService.type.items,
        [],
    );
    store.dispatch(
        appActions.setAppData({
            domain: 'test.example.com',
            user: ME,
            company: { ID: 77, TITLE: 'Ромашка' },
            deal: null,
            task: null,
            placement: {
                placement: 'CRM_COMPANY_DETAIL_TAB',
                options: { ID: 77 },
            },
            display: { mode: APP_DISPLAY_MODE.PUBLIC, isDetailTab: false },
        } as unknown as Parameters<typeof appActions.setAppData>[0]),
    );
    store.dispatch(
        departmentActions.setDefaultParticipants({
            domain: 'test.example.com',
            currentUser: ME,
        }),
    );
    await store.dispatch(getResultMenu(EventItemResultType.RESULT, task));
    return store;
};

describe('поля формы новые, тело отчёта прежнее', () => {
    it('те же действия прежними и новыми полями дают один отчёт', async () => {
        // Прежние поля: значения по кругу и дата сразу через «T».
        const before = await openForm();
        before.dispatch(
            setCurrent({ type: TYPE, target: EV_TARGET.PLAN, index: 4 }),
        );
        before.dispatch(
            setCurrent({
                type: INITIATIVE,
                target: EV_TARGET.REPORT,
                index: 1,
            }),
        );
        before.dispatch(changePlanEventType(DATE, '2027-01-15T10:30'));

        // Новые: значение из списка, потом день, потом время.
        const after = await openForm();
        after.dispatch(
            setValue({
                type: TYPE,
                target: EV_TARGET.PLAN,
                code: COMMUNICATION_TYPE.FACE,
            }),
        );
        after.dispatch(
            setValue({
                type: INITIATIVE,
                target: EV_TARGET.REPORT,
                code: COMMUNICATION_INITIATIVE.CLIENT,
            }),
        );
        const { date } = after.getState().eventPlanService;
        after.dispatch(changePlanEventType(DATE, withDay(date, '2027-01-15')));
        after.dispatch(
            changePlanEventType(DATE, toPlanDate('2027-01-15 10:30')),
        );

        const body = buildReportBody(after.getState(), NOW);
        expect(body).toEqual(buildReportBody(before.getState(), NOW));
        expect(body.plan.deadline).toBe('15.01.2027 10:30:00');
        expect(body.plan.communication.type).toEqual({
            id: 0,
            code: 'face',
            name: 'Выезд',
        });
        expect(body.report.communication.initiative.code).toBe('incoming');
        // Руководитель по умолчанию уходит одним номером, без карточки.
        expect(body.plan.createdBy).toEqual({ ID: 1 });
    });
});
