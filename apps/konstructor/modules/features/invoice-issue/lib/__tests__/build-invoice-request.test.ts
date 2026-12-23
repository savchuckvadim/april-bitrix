import { describe, expect, it } from 'vitest';
import {
    catalog,
    comparisonRowOf,
    compositionOf,
    garantRowOf,
    syncedAlternative,
    syncedGeneral,
} from '@/modules/entities/document-payload/lib/__fixtures__/two-garant-set';
import { createSet } from '@/modules/entities/row-set';
import {
    buildInvoiceGenerateRequest,
    MAX_CANCEL_INVOICES,
    type InvoiceRequestInput,
} from '../build-invoice-request.util';
import { retryStillApplies } from '../issue-retry.util';
import { requestFingerprint } from '../operation-id.util';
import { initialSetsChoice, toggleAlternative, toggleGeneral } from '../invoice-sets-choice.util';

const general = syncedGeneral([garantRowOf('main', 'main', 'buh', compositionOf('buh'))]);
const alternativeSets = [
    syncedAlternative('a1', [comparisonRowOf('a1_garant', 'a1', 'ur', compositionOf('ur'))]),
    syncedAlternative('a2', [comparisonRowOf('a2_garant', 'a2', 'expert', compositionOf('expert'))]),
];

const input = (patch: Partial<InvoiceRequestInput> = {}): InvoiceRequestInput => ({
    domain: 'portal.test',
    dealId: 37844,
    companyId: 501,
    requesterUserId: '15',
    providerId: 3,
    clientType: 'org',
    catalog,
    general,
    alternative: [],
    choice: initialSetsChoice(),
    recipient: { name: '', nameCase: '', inn: '7707083893', companyName: 'ООО Ромашка', position: '', positionCase: '' },
    manager: { name: 'Иван Петров', email: 'i@p.test', phone: '1', position: 'Менеджер' },
    format: 'pdf',
    withStamps: true,
    invoiceNumber: '',
    invoiceDate: '2026-12-21',
    variantSmartId: null,
    flowFields: {},
    cancelInvoiceIds: [],
    operationId: 'op-1',
    ...patch,
});

const built = (patch: Partial<InvoiceRequestInput> = {}) => {
    const request = buildInvoiceGenerateRequest(input(patch));
    if (!request) throw new Error('запрос не собран');
    return request;
};

describe('buildInvoiceGenerateRequest', () => {
    it('пустая сделка: быстрый счёт без варианта, номер пустой, наборов для сравнения нет', () => {
        const request = built();
        expect(request).toMatchObject({
            domain: 'portal.test',
            operationId: 'op-1',
            dealId: 37844,
            companyId: 501,
            requesterUserId: '15',
            format: 'pdf',
            withStamps: true,
            providerId: 3,
            clientType: 'org',
            invoice: { needGeneralInvoice: true, needManyInvoices: false, invoiceNumber: '', invoiceDate: '2026-12-21' },
        });
        expect(request).not.toHaveProperty('variantSmartId');
        expect(request).not.toHaveProperty('cancelInvoiceIds');
        expect(request).not.toHaveProperty('salesFlow');
        expect(request.sets.general.length).toBeGreaterThan(0);
        expect(request.sets.alternative).toEqual([]);
        expect(request.complect.length).toBeGreaterThan(0);
        expect(request.supply).toBeTruthy();
        expect(request.contract).toBeTruthy();
    });

    it('текущий вариант: счёт привязан к варианту, номер из сделки обрезается по краям', () => {
        const request = built({ variantSmartId: 7, invoiceNumber: ' 120 ', flowFields: { salesFlow: true } });
        expect(request.variantSmartId).toBe(7);
        expect(request.invoice.invoiceNumber).toBe('120');
        expect(request.salesFlow).toBe(true);
    });

    it('новый вариант: тот же запрос, привязка к новому варианту', () => {
        expect(built({ variantSmartId: 12 }).variantSmartId).toBe(12);
    });

    it('наборы галочками: отмечены все для сравнения — уходит вся сборка и все индексы', () => {
        const choice = toggleAlternative(toggleAlternative(initialSetsChoice(), 'a1'), 'a2');
        const request = built({ alternative: alternativeSets, choice });
        expect(request.invoice).toMatchObject({ needGeneralInvoice: true, needManyInvoices: true });
        expect(request.sets.alternative).toHaveLength(2);
        expect(request.alternativeIndexes).toEqual([0, 1]);
    });

    it('наборы галочками: ничего для сравнения не отмечено — наборы остаются в запросе, счета по ним не просят', () => {
        const request = built({ alternative: alternativeSets });
        expect(request.invoice).toMatchObject({ needGeneralInvoice: true, needManyInvoices: false });
        expect(request.sets.alternative).toHaveLength(2);
        expect(request).not.toHaveProperty('alternativeIndexes');
    });

    it('отмечена часть наборов для сравнения: уходит полная сборка, отмеченные названы индексами', () => {
        const choice = toggleAlternative(toggleGeneral(initialSetsChoice()), 'a2');
        const request = built({ alternative: alternativeSets, choice });
        expect(request.invoice).toMatchObject({ needGeneralInvoice: false, needManyInvoices: true });
        expect(request.sets.alternative).toHaveLength(2);
        expect(request.alternativeIndexes).toEqual([1]);
    });

    it('поток продаж: поля уходят как у КП, пустые не добавляются', () => {
        expect(built({ flowFields: { salesFlow: true } }).salesFlow).toBe(true);
        expect(built()).not.toHaveProperty('salesFlow');
    });

    it('PDF без печатей и Word: поле печатей уходит только у PDF', () => {
        expect(built({ withStamps: false }).withStamps).toBe(false);
        const word = built({ format: 'word' });
        expect(word.format).toBe('word');
        expect(word).not.toHaveProperty('withStamps');
    });

    it('аннулирование прежних: список, не больше двадцати', () => {
        const ids = Array.from({ length: 25 }, (_, index) => `inv-${index}`);
        expect(built({ cancelInvoiceIds: ['inv-1'] }).cancelInvoiceIds).toEqual(['inv-1']);
        expect(built({ cancelInvoiceIds: ids }).cancelInvoiceIds).toHaveLength(MAX_CANCEL_INVOICES);
    });

    it('номер, введённый после сбоя, меняет отпечаток: повтор с прежним ключом не годится', () => {
        const first = built({ invoiceNumber: '' });
        const retry = {
            plan: 'current' as const,
            variantCreated: true,
            variantSmartId: 7,
            invoiceDate: '2026-12-21',
            invoiceNumber: '',
            fingerprint: requestFingerprint(first),
            slot: { id: 'op-1', fingerprint: requestFingerprint(first) },
            manager: input().manager,
        };
        // тот же номер, другой ключ операции в теле: отпечаток прежний, повтор живёт
        expect(retryStillApplies(retry, requestFingerprint(built({ invoiceNumber: '', operationId: 'op-2' })))).toBe(true);
        // менеджер ввёл номер: другая отправка
        expect(retryStillApplies(retry, requestFingerprint(built({ invoiceNumber: '125' })))).toBe(false);
    });

    it('нет главной строки: нечего печатать', () => {
        expect(buildInvoiceGenerateRequest(input({ general: createSet('general', 'general') }))).toBeNull();
    });
});
