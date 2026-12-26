import { describe, expect, it } from 'vitest';
import type { IBXCompany } from '@bitrix/domain';
import type { IBXDeal } from '@bitrix/index';
import type { IBXUser } from '@bitrix/domain/interfaces/bitrix.interface';
import { signerPlanOf, signerSourceOf } from '@/modules/entities/deal/lib/utils/document-signer.util';
import { appActions, appReducer } from '../AppSlice';

const fromCompany = () =>
    appReducer(
        undefined,
        appActions.setAppData({
            domain: 'april-garant.bitrix24.ru',
            user: { ID: '5' } as IBXUser,
            deal: null,
            company: { ID: '9' } as unknown as IBXCompany,
            dealId: null,
            companyDealAbsent: true,
        }),
    );

describe('подписант сделки, только что созданной конструктором', () => {
    it('до чтения сделки её ответственный — менеджер, который её создал: окна подписи нет', () => {
        const app = appReducer(fromCompany(), appActions.setDealId(700));

        expect(app.createdDealAssigneeId).toBe(5);
        // у компании теперь есть сделка: признак «сделки нет» отработал
        expect(app.companyDealAbsent).toBe(false);
        expect(app.bitrix.assigneeStatus).toBe('none');
        expect(signerPlanOf(signerSourceOf(app))).toEqual({ kind: 'self' });
    });

    it('сделку прочитали — ответственный из неё самой', () => {
        const created = appReducer(fromCompany(), appActions.setDealId(700));
        const read = appReducer(created, appActions.setDeal({ ID: 700, ASSIGNED_BY_ID: '12' } as unknown as IBXDeal));

        expect(read.createdDealAssigneeId).toBeNull();
        expect(signerPlanOf(signerSourceOf(read))).toEqual({ kind: 'assignee', assigneeId: 12 });
    });

    it('вход из компании помнит, что сделки точно нет; переинициализация берёт новое значение', () => {
        expect(fromCompany().companyDealAbsent).toBe(true);
        const unknown = appReducer(
            fromCompany(),
            appActions.setAppData({
                domain: 'april-garant.bitrix24.ru',
                user: { ID: '5' } as IBXUser,
                deal: null,
                company: { ID: '9' } as unknown as IBXCompany,
                dealId: null,
            }),
        );
        expect(unknown.companyDealAbsent).toBe(false);
    });
});
