import type { RootState } from '@/modules/app/model/store';
import { createInitialStatePlanItems } from '@/modules/entities/EventPlan/lib/sevice/plan-service-util';
import { EV_SERVICE_PLAN_CODE } from '@/modules/entities/EventPlan/type/event-plan-service-type';
import { getInitialNoresultReason } from '@/modules/entities/EventReport/lib/noresult-reason';
import { EventItemResultType } from '@/modules/widgets/EventItem/model/EventItemSlice';

const PLAN_TYPES = createInitialStatePlanItems();
const NOTHING_DONE = Object.fromEntries(
    Object.values(EV_SERVICE_PLAN_CODE).map(code => [code, false]),
);

export const PHONE = { id: 4, code: 'call', name: 'Телефон' };
export const OUTGOING = { id: 1, code: 'outgoing', name: 'исходящий' };
export const CONTACT = { ID: '501', NAME: 'Анна' };
export const USER = { ID: 7, NAME: 'Иван' };
export const TASK = { id: '900', title: 'Обучение: сдача отчёта' };
export const PLACEMENT = {
    placement: 'CRM_COMPANY_DETAIL_TAB',
    options: { ID: 77 },
};

/** Заполненная форма: состоявшийся звонок и план на обучение. */
const getFilledState = () => ({
    app: {
        domain: 'test.example.com',
        bitrix: {
            user: USER,
            company: { ID: '77', TITLE: 'Ромашка' },
            deal: null as { ID: string } | null,
            placement: PLACEMENT,
            task: null,
        },
    },
    event: { isSending: true, operationId: 'a1b2-c3d4' },
    eventItemMenu: { isActive: true, type: EventItemResultType.RESULT },
    eventTask: { current: TASK as typeof TASK | null },
    eventServiceTask: {
        reportedGroups: { calls: 45, signals: [9] } as {
            calls: number | null;
            signals: number[];
        } | null,
    },
    eventReport: {
        report: {
            comment: 'Поговорили',
            noresultReason: getInitialNoresultReason(),
        },
    },
    eventPlanService: {
        type: {
            items: PLAN_TYPES,
            current: PLAN_TYPES[5],
            isChanged: false,
        },
        name: 'Показать новое',
        date: '2027-01-15T10:30',
        time: null,
        isActive: true,
        isExpired: false,
    },
    eventCommunication: {
        type: { current: { plan: PHONE, report: PHONE } },
        initiative: { current: { plan: OUTGOING, report: OUTGOING } },
    },
    serviceResults: { ...NOTHING_DONE } as Record<string, boolean>,
    eventDeal: {
        isActive: false,
        contractStart: { current: '' },
        contractEnd: { current: '' },
    },
    contact: {
        current: { plan: CONTACT, report: CONTACT } as Record<
            string,
            typeof CONTACT | null
        >,
        awaitedId: null as number | null,
    },
    department: { users: [USER], responsible: USER, createdBy: USER },
});

type FilledState = ReturnType<typeof getFilledState>;

export const getState = (
    change: (state: FilledState) => void = () => undefined,
): RootState => {
    const state = getFilledState();
    change(state);
    return state as unknown as RootState;
};
