import { describe, expect, it } from 'vitest';
import type { RootState } from '@/modules/app/model/store';
import { offerDocumentActions, offerDocumentReducer } from '@/modules/entities/offer-document';
import { selectInitialInvoiceNumber } from '../../model/invoice-issue.selectors';
import { pinTypedNumber, shownInvoiceNumber } from '../typed-invoice-number.util';

describe('номер в форме счёта и поставщик', () => {
    const typed = { value: 'С-7', providerId: '1' };

    it('введённый номер держится при том же поставщике', () => {
        expect(shownInvoiceNumber({ typed, providerId: '1', plan: 'current', initialNumber: 'С-1' })).toBe('С-7');
    });

    it('сменили поставщика — введённый номер снят, показывается номер по умолчанию', () => {
        expect(shownInvoiceNumber({ typed, providerId: '2', plan: 'current', initialNumber: '' })).toBe('');
        expect(shownInvoiceNumber({ typed, providerId: '2', plan: 'current', initialNumber: 'С-1' })).toBe('С-1');
    });

    it('без ввода новый вариант начинается с пустого номера', () => {
        expect(shownInvoiceNumber({ typed: null, providerId: '1', plan: 'new-variant', initialNumber: 'С-1' })).toBe('');
        expect(shownInvoiceNumber({ typed: null, providerId: '1', plan: 'current', initialNumber: 'С-1' })).toBe('С-1');
    });

    it('фиксация: ввод при этом поставщике остаётся, иначе фиксируется показанный номер', () => {
        expect(pinTypedNumber(typed, 'С-1', '1')).toBe(typed);
        expect(pinTypedNumber(typed, 'С-1', '2')).toEqual({ value: 'С-1', providerId: '2' });
        expect(pinTypedNumber(null, '', '2')).toEqual({ value: '', providerId: '2' });
    });
});

describe('номер по умолчанию после смены поставщика', () => {
    /** Состояние, которое читает селектор: сделка с номером счёта прежнего поставщика. */
    const stateWith = (offerDocument: RootState['offerDocument']): RootState =>
        ({
            offerDocument,
            app: { bitrix: { deal: { UF_CRM_INV_NUMBER: 'С-15' } } },
            portal: { current: { bitrixDeal: { bitrixfields: [{ code: 'invoice_number', bitrixId: 'INV_NUMBER', items: [] }] } } },
        }) as unknown as RootState;

    it('до смены — номер из поля сделки', () => {
        expect(selectInitialInvoiceNumber(stateWith(offerDocumentReducer(undefined, { type: 'init' })))).toBe('С-15');
    });

    it('после смены номер сделки и выданный в сессии не подставляются', () => {
        let offerDocument = offerDocumentReducer(undefined, offerDocumentActions.setLastIssuedInvoiceNumber('С-16'));
        offerDocument = offerDocumentReducer(offerDocument, offerDocumentActions.dropInvoiceNumber());
        expect(selectInitialInvoiceNumber(stateWith(offerDocument))).toBe('');
    });

    it('экран КП, открытый после смены, номер сделки тоже не берёт', () => {
        let offerDocument = offerDocumentReducer(undefined, offerDocumentActions.dropInvoiceNumber());
        offerDocument = offerDocumentReducer(
            offerDocument,
            offerDocumentActions.setDefaults({ recipient: offerDocument.recipient, invoice: { invoiceNumber: 'С-15' } }),
        );
        expect(offerDocument.invoice.invoiceNumber).toBe('');
        // новый номер, взятый у нумератора нового поставщика, дальше держится
        offerDocument = offerDocumentReducer(offerDocument, offerDocumentActions.setInvoiceNumber('И-1'));
        expect(selectInitialInvoiceNumber(stateWith(offerDocument))).toBe('И-1');
    });

    it('новая сделка в плейсменте (reset) снимает отметку', () => {
        let offerDocument = offerDocumentReducer(undefined, offerDocumentActions.dropInvoiceNumber());
        offerDocument = offerDocumentReducer(offerDocument, offerDocumentActions.reset());
        expect(offerDocument.dealInvoiceNumberStale).toBe(false);
    });
});
