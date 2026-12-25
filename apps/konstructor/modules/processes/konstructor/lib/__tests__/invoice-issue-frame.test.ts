import { describe, expect, it } from 'vitest';
import { ROUTE_KONSTRUCTOR, type InvoiceReturn } from '@/modules/shared/lib/routing';
import { decideInvoiceIssueSteps, invoiceIssueFrameProps } from '../invoice-issue-frame.util';

const fromHub: InvoiceReturn = { from: ROUTE_KONSTRUCTOR.DOCUMENT, back: null };
const fromJournal: InvoiceReturn = { from: ROUTE_KONSTRUCTOR.INVOICES, back: null };

describe('степпер над формой счёта решается, когда слепок разложен', () => {
    it('слепок ещё не разложен — решать рано', () => {
        expect(decideInvoiceIssueSteps({ ...fromJournal, isSnapshotSettled: false, hasMainRow: false, isExpressActive: false })).toBeNull();
    });

    it('разложен: со сборкой или с шага потока — степпер, пустая сделка из вкладки — без него', () => {
        expect(decideInvoiceIssueSteps({ ...fromJournal, isSnapshotSettled: true, hasMainRow: true, isExpressActive: false })).toBe(true);
        expect(decideInvoiceIssueSteps({ ...fromHub, isSnapshotSettled: true, hasMainRow: false, isExpressActive: false })).toBe(true);
        expect(decideInvoiceIssueSteps({ ...fromJournal, isSnapshotSettled: true, hasMainRow: false, isExpressActive: false })).toBe(false);
    });

    it('строка экспресс-счёта сборкой сделки не считается: форма из вкладки — без степпера', () => {
        expect(decideInvoiceIssueSteps({ ...fromJournal, isSnapshotSettled: true, hasMainRow: true, isExpressActive: true })).toBe(false);
    });
});

describe('пропсы рамки формы', () => {
    it('объявления «Сделка не сохранена» нет никогда: его «Пересохранить» записало бы черновик формы', () => {
        for (const decided of [null, true, false]) {
            for (const stepper of ['full', 'slim', 'hidden'] as const) {
                expect(invoiceIssueFrameProps({ decided, stepper }).notice).toBeNull();
            }
        }
    });

    it('степпер — только по принятому решению и не на скрытой полосе', () => {
        expect(invoiceIssueFrameProps({ decided: null, stepper: 'full' }).showNav).toBe(false);
        expect(invoiceIssueFrameProps({ decided: false, stepper: 'full' }).showNav).toBe(false);
        expect(invoiceIssueFrameProps({ decided: true, stepper: 'full' })).toEqual({ showNav: true, compact: false, notice: null });
        expect(invoiceIssueFrameProps({ decided: true, stepper: 'slim' })).toEqual({ showNav: true, compact: true, notice: null });
        expect(invoiceIssueFrameProps({ decided: true, stepper: 'hidden' }).showNav).toBe(false);
    });
});
