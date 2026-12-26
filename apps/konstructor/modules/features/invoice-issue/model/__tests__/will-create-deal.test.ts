import { describe, expect, it } from 'vitest';
import type { RootState } from '@/modules/app/model/store';
import { selectWillCreateDealForInvoice } from '../invoice-issue.selectors';

const stateOf = (app: Partial<RootState['app']> & { company?: { ID: string } | null }): RootState =>
    ({
        app: {
            expressInvoice: true,
            dealId: null,
            companyDealAbsent: true,
            ...app,
            bitrix: { company: app.company === undefined ? { ID: '9' } : app.company },
        },
    }) as unknown as RootState;

describe('форма сама создаёт сделку только в экспресс-счёте из компании, где сделки точно нет', () => {
    it('экспресс идёт, сделки нет и это известно, компания есть — создаёт', () => {
        expect(selectWillCreateDealForInvoice(stateOf({}))).toBe(true);
    });

    it('без флага экспресса сделка не создаётся', () => {
        expect(selectWillCreateDealForInvoice(stateOf({ expressInvoice: false }))).toBe(false);
    });

    it('поиск сделки компании не удался — неизвестно, вторую сделку не заводим', () => {
        expect(selectWillCreateDealForInvoice(stateOf({ companyDealAbsent: false }))).toBe(false);
    });

    it('сделка уже есть или компании нет — не создаёт', () => {
        expect(selectWillCreateDealForInvoice(stateOf({ dealId: 700 }))).toBe(false);
        expect(selectWillCreateDealForInvoice(stateOf({ company: null }))).toBe(false);
    });
});
