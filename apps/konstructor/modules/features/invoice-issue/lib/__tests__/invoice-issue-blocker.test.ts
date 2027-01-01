import { describe, expect, it } from 'vitest';
import { RQ_TYPE } from '@/modules/entities/bx-rq/model/types';
import { CLIENT_TYPE_REQUIRED_BLOCKER } from '@/modules/entities/offer-document/lib/client-type.util';
import {
    INVOICE_INN_INVALID_BLOCKER,
    INVOICE_INN_REQUIRED_BLOCKER,
} from '@/modules/entities/offer-document/lib/invoice-inn.util';
import {
    COMPOSITION_ERRORS_BLOCKER,
    DEAL_SENDING_BLOCKER,
    invoiceIssueBlocker,
    isDealSendBlockingInvoice,
    NO_COMPANY_BLOCKER,
    NO_DEAL_BLOCKER,
    SNAPSHOT_FAILED_BLOCKER,
    VARIANTS_FAILED_BLOCKER,
    NO_MAIN_ROW_BLOCKER,
    NO_PROVIDER_BLOCKER,
    NO_REGION_BLOCKER,
    NO_SETS_BLOCKER,
    VARIANTS_BUSY_BLOCKER,
    type InvoiceIssueBlockerInput,
} from '../invoice-issue-blocker.util';

const ready = (patch: Partial<InvoiceIssueBlockerInput> = {}): InvoiceIssueBlockerInput => ({
    hasDomain: true,
    dealId: 37844,
    canCreateDeal: false,
    companyId: 501,
    hasMainRow: true,
    hasCompositionErrors: false,
    regionCode: 'stv',
    hasProvider: true,
    clientType: RQ_TYPE.ORGANIZATION,
    requisiteInn: '7707083893',
    isNothingChosen: false,
    isVariantsBusy: false,
    isVariantsFailed: false,
    rejectedVariant: null,
    isSnapshotFailed: false,
    isDealSending: false,
    ...patch,
});

describe('блокеры формы «Выставить счёт»', () => {
    it('всё есть: можно', () => {
        expect(invoiceIssueBlocker(ready())).toBeNull();
    });

    it.each([
        [{ dealId: null }, NO_DEAL_BLOCKER],
        [{ hasDomain: false }, NO_DEAL_BLOCKER],
        [{ hasMainRow: false }, NO_MAIN_ROW_BLOCKER],
        [{ hasCompositionErrors: true }, COMPOSITION_ERRORS_BLOCKER],
        [{ regionCode: null }, NO_REGION_BLOCKER],
        [{ hasProvider: false }, NO_PROVIDER_BLOCKER],
        [{ isNothingChosen: true }, NO_SETS_BLOCKER],
        [{ isVariantsBusy: true }, VARIANTS_BUSY_BLOCKER],
        [{ companyId: 0 }, NO_COMPANY_BLOCKER],
        [{ isVariantsFailed: true }, VARIANTS_FAILED_BLOCKER],
        [{ rejectedVariant: 'Вариант отклонён' }, 'Вариант отклонён'],
        [{ isDealSending: true }, DEAL_SENDING_BLOCKER],
        [{ isSnapshotFailed: true, hasMainRow: false }, SNAPSHOT_FAILED_BLOCKER],
        [{ clientType: null }, CLIENT_TYPE_REQUIRED_BLOCKER],
        [{ requisiteInn: null }, INVOICE_INN_REQUIRED_BLOCKER],
        [{ requisiteInn: '123' }, INVOICE_INN_INVALID_BLOCKER],
    ] as Array<[Partial<InvoiceIssueBlockerInput>, string]>)('%j: понятная причина', (patch, text) => {
        expect(invoiceIssueBlocker(ready(patch))).toBe(text);
    });

    it('порядок: сначала сделка и сборка, потом реквизиты клиента', () => {
        expect(invoiceIssueBlocker(ready({ hasMainRow: false, clientType: null, requisiteInn: null }))).toBe(
            NO_MAIN_ROW_BLOCKER,
        );
        expect(invoiceIssueBlocker(ready({ clientType: null, requisiteInn: null }))).toBe(
            CLIENT_TYPE_REQUIRED_BLOCKER,
        );
    });
});

describe('экспресс-счёт из компании без сделки', () => {
    const fromCompany = (patch: Partial<InvoiceIssueBlockerInput> = {}) =>
        ready({ dealId: null, canCreateDeal: true, ...patch });

    it('«сначала сохраните сделку» не действует: сделку создаст кнопка формы', () => {
        expect(invoiceIssueBlocker(fromCompany())).toBeNull();
    });

    it.each([
        [{ companyId: 0 }, NO_COMPANY_BLOCKER],
        [{ clientType: null }, CLIENT_TYPE_REQUIRED_BLOCKER],
        [{ requisiteInn: null }, INVOICE_INN_REQUIRED_BLOCKER],
        [{ hasProvider: false }, NO_PROVIDER_BLOCKER],
        [{ regionCode: null }, NO_REGION_BLOCKER],
        [{ hasMainRow: false }, NO_MAIN_ROW_BLOCKER],
        [{ hasDomain: false }, NO_DEAL_BLOCKER],
    ] as Array<[Partial<InvoiceIssueBlockerInput>, string]>)('остальные блокеры действуют: %j', (patch, text) => {
        expect(invoiceIssueBlocker(fromCompany(patch))).toBe(text);
    });

    it('без режима экспресса сделка без сохранения по-прежнему нужна', () => {
        expect(invoiceIssueBlocker(ready({ dealId: null, canCreateDeal: false }))).toBe(NO_DEAL_BLOCKER);
    });
});

describe('сохранение сделки и счёт', () => {
    it('бэк ещё не ответил на сохранение сделки (фаза request) — счёт ждёт', () => {
        expect(isDealSendBlockingInvoice({ status: 'sending', phase: 'request' })).toBe(true);
    });

    it.each([
        ['опрос записи (фаза write)', { status: 'sending', phase: 'write' }],
        ['сохранение закончилось', { status: 'done', phase: null }],
        ['сохранение упало', { status: 'error', phase: null }],
        ['сохранений не было', { status: 'idle', phase: null }],
    ] as const)('%s — счёт не держит', (_title, dealSend) => {
        expect(isDealSendBlockingInvoice(dealSend)).toBe(false);
    });
});
