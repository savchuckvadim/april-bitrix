import { describe, expect, it } from 'vitest';
import { ONEC_PAYMENTS_PAGE_SIZE } from '../../consts/onec-payments.consts';
import type { OnecPaymentRaw } from '../../model';
import { formatDay } from '../format.util';
import { toOnecPayment } from '../onec-payment-normalize.util';
import {
    canReleasePayment,
    canResolvePayment,
    describeDraftBalance,
    describeRef,
    hasPaymentsFilter,
    toPaymentRowView,
    toPaymentsQuery,
    toResolveLines,
} from '../onec-payment-view.util';
import { allocation, candidate, payment } from './fixtures';

/** Пробелы разрядов у Intl бывают неразрывными — сравниваем без них. */
const plain = (text: string | null) => (text ?? '').replace(/\s/g, ' ');

describe('toPaymentsQuery / hasPaymentsFilter', () => {
    it('без фильтров — только портал и страница', () => {
        expect(toPaymentsQuery(3, {}, 1)).toEqual({ portalId: 3, page: 1, pageSize: ONEC_PAYMENTS_PAGE_SIZE });
        expect(hasPaymentsFilter({})).toBe(false);
    });

    it('состояние и дата «с» уходят как есть', () => {
        expect(toPaymentsQuery(3, { state: 'unmatched', from: '2026-12-01' }, 2)).toEqual({
            portalId: 3,
            page: 2,
            pageSize: ONEC_PAYMENTS_PAGE_SIZE,
            state: 'unmatched',
            from: '2026-12-01',
        });
        expect(hasPaymentsFilter({ from: '2026-12-01' })).toBe(true);
    });
});

describe('canResolvePayment', () => {
    it('спорное проведённое поступление с живым кандидатом', () => {
        expect(canResolvePayment(payment({ candidates: [candidate()] }))).toBe(true);
    });

    it('отмена, нет кандидатов, все отменены, другое состояние — нельзя', () => {
        expect(canResolvePayment(payment({ status: 'cancelled', candidates: [candidate()] }))).toBe(false);
        expect(canResolvePayment(payment({ candidates: [] }))).toBe(false);
        expect(canResolvePayment(payment({ candidates: [candidate({ status: 'cancelled' })] }))).toBe(false);
        expect(canResolvePayment(payment({ state: 'failed', candidates: [candidate()] }))).toBe(false);
    });
});

describe('canReleasePayment', () => {
    it('найденная или привязанная вручную оплата с долями', () => {
        expect(canReleasePayment(payment({ state: 'matched', allocations: [allocation()] }))).toBe(true);
        expect(canReleasePayment(payment({ state: 'resolved', allocations: [allocation()] }))).toBe(true);
    });

    it('без долей, отмена, спорная — нельзя', () => {
        expect(canReleasePayment(payment({ state: 'matched', allocations: [] }))).toBe(false);
        expect(
            canReleasePayment(payment({ state: 'matched', status: 'cancelled', allocations: [allocation()] })),
        ).toBe(false);
        expect(canReleasePayment(payment({ state: 'unmatched', allocations: [allocation()] }))).toBe(false);
    });
});

describe('toPaymentRowView', () => {
    it('найденная оплата: доли, способ, без блока кандидатов', () => {
        const row = toPaymentRowView(
            payment({ state: 'matched', matchType: 'number', orgInn: '2629006843', allocations: [allocation()] }),
        );
        expect(row.state.label).toBe('Разложена');
        expect(row.matchType).toBe('по номеру счёта');
        expect(row.orgInn).toBe('наша организация: 2629006843');
        expect(row.paymentNumber).toBe('№ 245');
        expect(row.paymentDate).toBe(formatDay('2026-12-13'));
        expect(row.allocations[0]?.invoice).toBe('№ 112-6813 v2');
        expect(plain(row.allocations[0]?.amount ?? null)).toBe('1 000,00 ₽ из 1 000,00 ₽');
        expect(row.showCandidates).toBe(false);
        expect(row.canRelease).toBe(true);
        expect(row.canResolve).toBe(false);
    });

    it('спорная без кандидатов: пояснение вместо списка', () => {
        const row = toPaymentRowView(payment({ candidates: [] }));
        expect(row.showCandidates).toBe(true);
        expect(row.candidatesNote).not.toBeNull();
        expect(row.canResolve).toBe(false);
    });

    it('спорная отмена: пояснение про отмену', () => {
        const row = toPaymentRowView(payment({ status: 'cancelled', candidates: [candidate()] }));
        expect(row.candidatesNote).toContain('отмена поступления');
    });

    it('незнакомое состояние с бэка показывается как есть', () => {
        const row = toPaymentRowView(payment({ state: 'archived' as never }));
        expect(row.state).toMatchObject({ label: 'archived', tone: 'neutral' });
    });
});

describe('describeRef', () => {
    it('номер, сумма, дата и источник', () => {
        expect(
            plain(describeRef({ number: '112-6813', sum: 50432, date: '2026-12-13', source: 'invoices' })),
        ).toBe('№ 112-6813 · 50 432,00 ₽ · 13.12.2026 (расшифровка 1С)');
        expect(describeRef({ number: '7', sum: null, date: null, source: 'purpose' })).toBe(
            '№ 7 (назначение платежа)',
        );
    });
});

describe('toResolveLines / describeDraftBalance', () => {
    it('отметка, сумма и ошибка берутся из черновика', () => {
        const pay = payment({
            candidates: [candidate({ id: 'a', sum: 1000, paidSum: 250 }), candidate({ id: 'b', status: 'cancelled' })],
        });
        const [a, b] = toResolveLines(pay, { a: '' }, ['a']);
        expect(a).toMatchObject({ checked: true, sumText: '', invalid: true, selectable: true });
        expect(plain(a?.remainder ?? null)).toBe('750,00 ₽');
        expect(b).toMatchObject({ checked: false, selectable: false });
    });

    it('остаток словами', () => {
        expect(plain(describeDraftBalance(250))).toBe('Не распределено: 250,00 ₽');
        expect(plain(describeDraftBalance(-10))).toBe('Больше суммы платежа на 10,00 ₽');
        expect(describeDraftBalance(0)).toBeNull();
    });
});

describe('toOnecPayment', () => {
    it('nullable-поля приведены, invoice в домен не попадает', () => {
        // значение «не того» типа, как его мог бы прислать бэк: проверка нормализатора
        const loose = (value: string | number): never => value as never;
        const raw: OnecPaymentRaw = {
            operationId: 'op',
            paymentId: 'pay',
            status: 'paid',
            state: 'unmatched',
            allocations: [],
            sum: 1000,
            number: loose('245'),
            inn: null,
            purpose: loose(''),
            invoice: null,
            refs: [{ number: '112', sum: loose('50432.00'), date: null, source: 'invoices' }],
            candidates: [
                {
                    id: 'c1',
                    number: '112',
                    version: 1,
                    superseded: false,
                    dealId: 1,
                    sum: 1000,
                    paidSum: loose('100'),
                    status: 'issued',
                    complectTitle: loose('Гарант-Офис'),
                    issuedAt: '2026-12-13',
                },
            ],
        };
        const result = toOnecPayment(raw);
        expect(result).not.toHaveProperty('invoice');
        expect(result.number).toBe('245');
        expect(result.inn).toBeNull();
        expect(result.purpose).toBeNull();
        expect(result.matchType).toBeNull();
        expect(result.refs[0]?.sum).toBe(50432);
        expect(result.candidates[0]).toMatchObject({ paidSum: 100, complectTitle: 'Гарант-Офис' });
    });
});
