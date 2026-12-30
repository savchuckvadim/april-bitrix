import { describe, expect, it } from 'vitest';
import { getServiceTaskGroupId } from '@workspace/pbx';
import { EventItemResultType } from '@/modules/widgets/EventItem/model/EventItemSlice';
import { buildReportBody } from '../report-body';
import {
    CONTACT,
    getState,
    OUTGOING,
    PHONE,
    PLACEMENT,
    TASK,
    USER,
} from './report-state.fixture';

describe('buildReportBody', () => {
    it('состоявшийся звонок с планом: полный набор полей', () => {
        const body = buildReportBody(
            getState(state => {
                state.serviceResults.edu = true;
                state.serviceResults.pere_long = true;
            }),
        );

        expect(Object.keys(body).sort()).toEqual([
            'bx',
            'currentTask',
            'departament',
            'domain',
            'operationId',
            'placement',
            'plan',
            'report',
        ]);
        expect(body.domain).toBe('test.example.com');
        expect(body.placement).toEqual(PLACEMENT);
        expect(body.currentTask).toEqual(TASK);
        expect(body.departament).toEqual({ currentUser: USER });
        expect(body.operationId).toBe('a1b2-c3d4');
        expect(body.plan).toEqual({
            responsibility: USER,
            createdBy: USER,
            type: {
                items: expect.arrayContaining([
                    { id: 6, code: 'edu', name: 'Обучение' },
                ]),
                current: { id: 6, code: 'edu', name: 'Обучение' },
                isChanged: false,
            },
            name: 'Показать новое',
            deadline: '15.01.2027 10:30:00',
            contact: CONTACT,
            isActive: true,
            isExpired: false,
            communication: { type: PHONE, initiative: OUTGOING },
        });
        expect(body.report).toEqual({
            resultStatus: 'result',
            description: 'Поговорили',
            noresultReason: expect.objectContaining({
                current: expect.objectContaining({ code: 'nopickup' }),
            }),
            contact: CONTACT,
            results: {
                edu: true,
                edu_first: false,
                presentation: false,
                signal: false,
            },
            spontaneous: [
                { code: 'edu', name: 'Обучение' },
                { code: 'pere_long', name: 'Общение по продлению' },
            ],
            communication: { type: PHONE, initiative: OUTGOING },
        });
    });

    it('ID компании уходит как пришёл из Битрикса, без сделки — null', () => {
        expect(buildReportBody(getState()).bx).toEqual({
            taskGroupId: 45,
            companyId: '77',
            dealId: null,
        });
    });

    it('сделка есть — уходит её ID', () => {
        const body = buildReportBody(
            getState(state => {
                state.app.bitrix.deal = { ID: '31' };
            }),
        );
        expect(body.bx.dealId).toBe('31');
    });

    it.each([
        ['бэк не ответил', null],
        ['группа звонков не настроена', { calls: null, signals: [9] }],
    ])('задача уходит в группу, где её ищет список: %s', (_name, groups) => {
        const { bx, domain } = buildReportBody(
            getState(state => {
                state.eventServiceTask.reportedGroups = groups;
            }),
        );
        expect(bx.taskGroupId).toBe(getServiceTaskGroupId(domain));
    });

    it('список контактов не пришёл — контакт задачи уходит номером', () => {
        const body = buildReportBody(
            getState(state => {
                state.contact.current = { plan: null, report: null };
                state.contact.awaitedId = 501;
            }),
        );
        expect(body.report.contact).toEqual({ ID: 501 });
        expect(body.plan.contact).toEqual({ ID: 501 });
    });

    it('контакта нет — уходит null', () => {
        const body = buildReportBody(
            getState(state => {
                state.contact.current = { plan: null, report: null };
            }),
        );
        expect(body.report.contact).toBeNull();
        expect(body.plan.contact).toBeNull();
    });

    it('новое событие: задачи нет', () => {
        const body = buildReportBody(
            getState(state => {
                state.eventTask.current = null;
                state.eventItemMenu.type = EventItemResultType.NEW;
            }),
        );
        expect(body.currentTask).toBeNull();
        expect(body.report.resultStatus).toBe('new');
    });

    it('выключенный план с очищенной датой не роняет отправку', () => {
        const body = buildReportBody(
            getState(state => {
                state.eventPlanService.isActive = false;
                state.eventPlanService.date = '';
            }),
            new Date(2026, 11, 29, 9, 46),
        );
        expect(body.plan.isActive).toBe(false);
        expect(body.plan.deadline).toBe('29.12.2026 09:46:00');
    });
});
