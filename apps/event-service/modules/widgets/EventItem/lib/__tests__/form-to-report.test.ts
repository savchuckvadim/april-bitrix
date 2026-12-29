import type { BXTask, BXUser } from '@workspace/bx';
import { describe, expect, it } from 'vitest';
import { appActions } from '@/modules/app/model/slice/AppSlice';
import { type AppStore, setupStore } from '@/modules/app/model/store';
import { APP_DISPLAY_MODE } from '@/modules/app/types/app/app-type';
import {
    toPlanDate,
    withDay,
} from '@/modules/entities/EventPlan/lib/plan-date';
import { changePlanProp } from '@/modules/entities/EventPlan/model/EventPlanServiceThunk';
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
const { setValue } = eventCommunicationActions;
const { DATE, TYPE: PLAN_TYPE } = EV_PLAN_SERVICE_PROP;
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

describe('поля формы → отчёт', () => {
    it('выбранные связь, день и время уходят как есть', async () => {
        const form = await openForm();
        form.dispatch(
            setValue({
                type: TYPE,
                target: EV_TARGET.PLAN,
                code: COMMUNICATION_TYPE.FACE,
            }),
        );
        form.dispatch(
            setValue({
                type: INITIATIVE,
                target: EV_TARGET.REPORT,
                code: COMMUNICATION_INITIATIVE.CLIENT,
            }),
        );
        const { date } = form.getState().eventPlanService;
        form.dispatch(changePlanProp(DATE, withDay(date, '2027-01-15')));
        form.dispatch(changePlanProp(DATE, toPlanDate('2027-01-15 10:30')));

        const { plan, report } = buildReportBody(form.getState(), NOW);
        expect(plan.deadline).toBe('15.01.2027 10:30:00');
        expect(plan.communication).toEqual({
            type: { id: 0, code: 'face', name: 'Выезд' },
            initiative: { id: 1, code: 'outgoing', name: 'исходящий' },
        });
        expect(report.communication).toEqual({
            type: { id: 4, code: 'call', name: 'Телефон' },
            initiative: { id: 0, code: 'incoming', name: 'входящий' },
        });
        // Руководитель по умолчанию уходит одним номером, без карточки.
        expect(plan.createdBy).toEqual({ ID: 1 });
    });

    it('с видом события меняется и обычная для него связь', async () => {
        const form = await openForm();
        const pickType = (code: string) => {
            const { items } = form.getState().eventPlanService.type;
            const { id } = items.find(item => item.code === code);
            form.dispatch(changePlanProp(PLAN_TYPE, String(id)));
            return buildReportBody(form.getState(), NOW).plan;
        };

        const answer = pickType('commer');
        expect(answer.type.current).toEqual({
            id: 3,
            code: 'commer',
            name: 'Ответ на обращение',
        });
        expect(answer.communication.initiative.code).toBe('incoming');
        expect(answer.communication.type.code).toBe('call');

        const learning = pickType('edu');
        expect(learning.communication.initiative.code).toBe('outgoing');
    });
});
