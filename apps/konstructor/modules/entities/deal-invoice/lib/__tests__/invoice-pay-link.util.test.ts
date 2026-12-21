import { describe, expect, it } from 'vitest';
import type { DealInvoicePayLink } from '../../model';
import {
    PAY_LINK_FALLBACK_ERROR,
    STALE_PAY_LINK_NOTE,
    isPayLinkEmailValid,
    parsePayLinkError,
    payLinkAmountDue,
    payLinkDrift,
    payLinkDriftText,
    payLinkFromResult,
    payLinkRowView,
    pickContactEmail,
} from '../invoice-pay-link.util';
import { makeInvoice } from './fixtures';

const link = (patch: Partial<DealInvoicePayLink> = {}): DealInvoicePayLink => ({
    payUrl: 'https://pay.example/abc',
    qrUrl: 'https://pay.example/abc.png',
    status: 'pending',
    email: 'client@example.com',
    amount: 10000,
    createdAt: '2026-12-20T10:00:00.000Z',
    stale: false,
    ...patch,
});

const httpError = (status: number, data: Record<string, unknown>) =>
    Object.assign(new Error(`Request failed with status code ${status}`), {
        isAxiosError: true,
        response: { status, data },
    });

describe('payLinkRowView', () => {
    it('нет ссылки и нельзя выдать: кнопки нет', () => {
        expect(payLinkRowView(makeInvoice())).toEqual({ kind: 'none', buttonLabel: null, note: null });
    });

    it('нет ссылки, выдача доступна: «Ссылка на оплату» создаёт', () => {
        expect(payLinkRowView(makeInvoice({ payLinkAvailable: true }))).toEqual({
            kind: 'create',
            buttonLabel: 'Ссылка на оплату',
            note: null,
        });
    });

    it('действующая ссылка: окно открывается сразу с ней, без пометки', () => {
        const view = payLinkRowView(makeInvoice({ payLink: link() }));
        expect(view).toEqual({ kind: 'open', buttonLabel: 'Ссылка на оплату', note: null });
    });

    it('устаревшая ссылка: пометка и «Показать ссылку», даже если выдача доступна', () => {
        const view = payLinkRowView(makeInvoice({ payLink: link({ stale: true }), payLinkAvailable: true }));
        expect(view).toEqual({ kind: 'stale', buttonLabel: 'Показать ссылку', note: STALE_PAY_LINK_NOTE });
    });

    it('оплаченный счёт со ссылкой: кнопка ведёт на просмотр', () => {
        const view = payLinkRowView(makeInvoice({ status: 'paid', payLink: link() }));
        expect(view).toEqual({ kind: 'stale', buttonLabel: 'Показать ссылку', note: null });
    });
});

describe('payLinkAmountDue', () => {
    it('выданный счёт: вся сумма', () => {
        expect(payLinkAmountDue({ status: 'issued', sum: 10000, paidSum: null })).toBe(10000);
    });

    it('частично оплаченный: остаток до копеек', () => {
        expect(payLinkAmountDue({ status: 'partial', sum: 10000.5, paidSum: 3000.2 })).toBe(7000.3);
    });

    it('выданный счёт игнорирует paidSum, переплата не уходит в минус', () => {
        expect(payLinkAmountDue({ status: 'issued', sum: 100, paidSum: 40 })).toBe(100);
        expect(payLinkAmountDue({ status: 'partial', sum: 100, paidSum: 150 })).toBe(0);
    });
});

describe('payLinkDrift', () => {
    it('сумма ссылки равна остатку: расхождения нет', () => {
        expect(payLinkDrift(makeInvoice(), link())).toBeNull();
    });

    it('частичная оплата после выдачи: расхождение суммы и понятный текст', () => {
        const invoice = makeInvoice({ status: 'partial', paidSum: 4000 });
        const drift = payLinkDrift(invoice, link());
        expect(drift).toEqual({ kind: 'amount', linkAmount: 10000, due: 6000 });
        const text = payLinkDriftText(drift) ?? '';
        expect(text).toMatch(/прошла оплата/);
        expect(text).toMatch(/Сообщите клиенту/);
    });

    it('оплаченный счёт: «Счёт оплачен», сумма не сверяется', () => {
        const drift = payLinkDrift(makeInvoice({ status: 'paid', paidSum: 10000 }), link());
        expect(drift).toEqual({ kind: 'paid' });
        expect(payLinkDriftText(drift)).toBe('Счёт оплачен.');
    });

    it('нет расхождения: текста нет', () => {
        expect(payLinkDriftText(null)).toBeNull();
    });
});

describe('e-mail для чека', () => {
    it('проверка формата: пробелы по краям терпимы, без домена нет, длиннее 254 нет', () => {
        expect(isPayLinkEmailValid(' a@b.ru ')).toBe(true);
        expect(isPayLinkEmailValid('a@b')).toBe(false);
        expect(isPayLinkEmailValid('')).toBe(false);
        expect(isPayLinkEmailValid(`${'a'.repeat(250)}@b.ru`)).toBe(false);
    });

    const scope = { dealId: 10, companyId: 5 };
    const contacts = [
        { origin: 'company' as const, emails: [{ value: 'company@mail.ru' }] },
        { origin: 'deal' as const, emails: [{ value: 'не адрес' }, { value: ' deal@mail.ru ' }] },
        { origin: 'both' as const, emails: [{ value: 'both@mail.ru' }] },
    ];

    it('сначала контакты сделки (deal, both), потом компании', () => {
        expect(pickContactEmail(contacts, scope, scope)).toBe('deal@mail.ru');
        expect(pickContactEmail([contacts[0]!], scope, scope)).toBe('company@mail.ru');
    });

    it('контакты загружены для другой сделки или компании, либо не загружены: подстановки нет', () => {
        expect(pickContactEmail(contacts, { dealId: 11, companyId: 5 }, scope)).toBe('');
        expect(pickContactEmail(contacts, { dealId: 10, companyId: null }, scope)).toBe('');
        expect(pickContactEmail(contacts, null, scope)).toBe('');
    });

    it('нет контактов или почты: пустая строка', () => {
        expect(pickContactEmail([], scope, scope)).toBe('');
        expect(pickContactEmail([{ origin: 'deal', emails: [{ value: '  ' }] }], scope, scope)).toBe('');
    });
});

describe('parsePayLinkError', () => {
    it('известный код: текст бэка как есть', () => {
        const error = parsePayLinkError(
            httpError(400, { message: 'Счёт уже не актуален', code: 'PAY_LINK_SUPERSEDED' }),
        );
        expect(error).toEqual({ code: 'PAY_LINK_SUPERSEDED', text: 'Счёт уже не актуален' });
    });

    it('сумма изменилась: код отдаётся наверх', () => {
        const error = parsePayLinkError(
            httpError(400, { message: 'Сумма изменилась', code: 'PAY_LINK_AMOUNT_CHANGED' }),
        );
        expect(error.code).toBe('PAY_LINK_AMOUNT_CHANGED');
    });

    it('нет кода: запасной русский текст, сырое сообщение сервера не показывается', () => {
        const error = parsePayLinkError(httpError(400, { message: 'Internal failure: ECONNRESET' }));
        expect(error).toEqual({ code: null, text: PAY_LINK_FALLBACK_ERROR });
    });

    it('неизвестный код: запасной текст', () => {
        const error = parsePayLinkError(httpError(400, { code: 'SOMETHING_NEW', message: 'raw' }));
        expect(error).toEqual({ code: null, text: PAY_LINK_FALLBACK_ERROR });
    });

    it('сеть: русский текст, не «Network Error»', () => {
        const error = parsePayLinkError(Object.assign(new Error('Network Error'), { isAxiosError: true }));
        expect(error.code).toBeNull();
        expect(error.text).not.toMatch(/Network/);
    });
});

describe('payLinkFromResult', () => {
    it('ссылка из ответа без предупреждений', () => {
        const result = { ...link(), warnings: ['комментарий не записан'] };
        expect(payLinkFromResult(result)).toEqual(link());
    });
});
