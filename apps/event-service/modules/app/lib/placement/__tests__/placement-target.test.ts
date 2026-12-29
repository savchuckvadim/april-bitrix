import { describe, expect, it } from 'vitest';
import { getCompanyIdFromTask, getPlacementTarget } from '../placement-target';

const callCard = (options: Record<string, unknown>) => ({
    placement: 'CALL_CARD',
    options,
});

describe('getPlacementTarget: откуда открыли приложение', () => {
    it('карточка компании: место и номер остаются как пришли', () => {
        expect(
            getPlacementTarget({
                placement: 'CRM_COMPANY_DETAIL_TAB',
                options: { ID: '12' },
            }),
        ).toEqual({
            kind: 'company',
            companyId: '12',
            placement: 'CRM_COMPANY_DETAIL_TAB',
        });
    });

    it('карточка сделки', () => {
        expect(
            getPlacementTarget({
                placement: 'CRM_DEAL_DETAIL_TAB',
                options: { ID: '7' },
            }),
        ).toEqual({ kind: 'deal', dealId: '7' });
    });

    it.each([
        ['taskId', { taskId: 31 }],
        ['TASK_ID', { TASK_ID: 31 }],
    ])('задача: номер в поле %s', (_name, options) => {
        expect(
            getPlacementTarget({ placement: 'TASK_VIEW_TAB', options }),
        ).toEqual({ kind: 'task', taskId: 31 });
    });

    it('карточка звонка: компания записана прямо в звонке', () => {
        expect(
            getPlacementTarget(
                callCard({
                    CRM_ENTITY_TYPE: 'COMPANY',
                    CRM_ENTITY_ID: '12',
                    CRM_BINDINGS: [{ ENTITY_TYPE: 'COMPANY', ENTITY_ID: '99' }],
                }),
            ),
        ).toEqual({ kind: 'company', companyId: '12', placement: 'COMPANY' });
    });

    it('карточка звонка по контакту: берём последнюю компанию из привязок', () => {
        expect(
            getPlacementTarget(
                callCard({
                    CRM_ENTITY_TYPE: 'CONTACT',
                    CRM_ENTITY_ID: '5',
                    CRM_BINDINGS: [
                        { ENTITY_TYPE: 'COMPANY', ENTITY_ID: '10' },
                        { ENTITY_TYPE: 'DEAL', ENTITY_ID: '20' },
                        { ENTITY_TYPE: 'COMPANY', ENTITY_ID: '12' },
                    ],
                }),
            ),
        ).toEqual({ kind: 'company', companyId: '12', placement: 'COMPANY' });
    });

    it('карточка звонка без компании', () => {
        expect(
            getPlacementTarget(
                callCard({ CRM_ENTITY_TYPE: 'CONTACT', CRM_ENTITY_ID: '5' }),
            ),
        ).toBeNull();
    });

    it('настраиваемое дело: компания в параметрах', () => {
        expect(
            getPlacementTarget({
                placement: 'DEFAULT',
                options: { companyId: 12, activityId: 3 },
            }),
        ).toEqual({ kind: 'company', companyId: 12, placement: 'COMPANY' });
    });

    it('настраиваемое дело: настоящее место вложено в параметры', () => {
        expect(
            getPlacementTarget({
                placement: 'DEFAULT',
                options: {
                    placement: 'CRM_DEAL_DETAIL_ACTIVITY',
                    options: { ID: 7 },
                },
            }),
        ).toEqual({ kind: 'deal', dealId: 7 });
    });

    it('настраиваемое дело: рядом с компанией только название места', () => {
        expect(
            getPlacementTarget({
                placement: 'DEFAULT',
                options: { placement: 'COMPANY', companyId: 12 },
            }),
        ).toEqual({ kind: 'company', companyId: 12, placement: 'COMPANY' });
    });

    it.each([
        ['меню', { placement: 'DEFAULT', options: {} }],
        ['пустые параметры списком', { placement: 'LEFT_MENU', options: [] }],
        ['лид', { placement: 'CRM_LEAD_DETAIL_TAB', options: { ID: 4 } }],
        ['ничего не пришло', null],
    ])('%s: компании нет', (_name, opened) => {
        expect(getPlacementTarget(opened)).toBeNull();
    });
});

describe('getCompanyIdFromTask', () => {
    it('находит компанию среди других привязок', () => {
        expect(getCompanyIdFromTask(['C_5', 'CO_12', 'D_7'])).toBe(12);
    });

    it.each([[['C_5', 'D_7']], [[]], [false as const], [null], [undefined]])(
        'привязки %j: компании нет',
        bindings => {
            expect(getCompanyIdFromTask(bindings)).toBeNull();
        },
    );
});
