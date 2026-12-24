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

describe('номер по умолчанию и поставщик', () => {
    /** Состояние, которое читает селектор: сделка с номером счёта, текущий поставщик и что помнит слепок. */
    const stateWith = (
        offerDocument: RootState['offerDocument'],
        {
            providerId = 'B',
            owner = null as { number: string; providerId: string } | null,
            snapshotProviderId = null as string | null,
        } = {},
    ): RootState =>
        ({
            offerDocument,
            documentProvider: { current: { id: providerId } },
            snapshot: {
                rememberedInvoiceOwners: [],
                invoiceNumberOwner: owner,
                provider: snapshotProviderId ? { id: snapshotProviderId, name: null } : null,
            },
            app: { bitrix: { deal: { UF_CRM_INV_NUMBER: 'С-15' } } },
            portal: { current: { bitrixDeal: { bitrixfields: [{ code: 'invoice_number', bitrixId: 'INV_NUMBER', items: [] }] } } },
        }) as unknown as RootState;

    const initial = () => offerDocumentReducer(undefined, { type: 'init' });

    it('чей номер сделки неизвестно — номер подставляется, как раньше', () => {
        expect(selectInitialInvoiceNumber(stateWith(initial()))).toBe('С-15');
    });

    it('номер сделки другого поставщика не подставляется, своего — подставляется', () => {
        const owner = { number: 'С-15', providerId: 'A' };
        expect(selectInitialInvoiceNumber(stateWith(initial(), { owner }))).toBe('');
        expect(selectInitialInvoiceNumber(stateWith(initial(), { owner, providerId: 'A' }))).toBe('С-15');
    });

    it('номер в сделке сменился после записи слепка — он поставщика слепка', () => {
        const owner = { number: 'С-14', providerId: 'B' };
        expect(selectInitialInvoiceNumber(stateWith(initial(), { owner, snapshotProviderId: 'A' }))).toBe('');
        expect(selectInitialInvoiceNumber(stateWith(initial(), { owner, snapshotProviderId: 'B' }))).toBe('С-15');
    });

    it('выданный в сессии счёт годится только своему поставщику', () => {
        const issued = offerDocumentReducer(
            initial(),
            offerDocumentActions.setLastIssuedInvoiceNumber({ number: 'С-16', providerId: 'A' }),
        );
        expect(selectInitialInvoiceNumber(stateWith(issued, { providerId: 'A' }))).toBe('С-16');
        // при B номер выданного на A счёта не берётся; номер сделки ничей — он и подставляется
        expect(selectInitialInvoiceNumber(stateWith(issued, { providerId: 'B' }))).toBe('С-15');
    });

    it('номер экрана КП помнит поставщика; уход от поставщика помечает ничьи номера прежним', () => {
        let offerDocument = offerDocumentReducer(
            initial(),
            offerDocumentActions.setDefaults({ recipient: initial().recipient, invoice: { invoiceNumber: 'С-15' } }),
        );
        offerDocument = offerDocumentReducer(offerDocument, offerDocumentActions.claimInvoiceNumbers('A'));
        expect(offerDocument.invoiceNumberProviderId).toBe('A');
        expect(selectInitialInvoiceNumber(stateWith(offerDocument, { providerId: 'B' }))).toBe('');
        expect(selectInitialInvoiceNumber(stateWith(offerDocument, { providerId: 'A' }))).toBe('С-15');

        // номер, введённый при B, — номер B
        offerDocument = offerDocumentReducer(
            offerDocument,
            offerDocumentActions.setInvoiceNumber({ number: 'И-1', providerId: 'B' }),
        );
        expect(selectInitialInvoiceNumber(stateWith(offerDocument, { providerId: 'B' }))).toBe('И-1');
    });

    it('новая сделка в плейсменте (reset) забывает поставщиков номеров', () => {
        let offerDocument = offerDocumentReducer(
            initial(),
            offerDocumentActions.setInvoiceNumber({ number: 'И-1', providerId: 'B' }),
        );
        offerDocument = offerDocumentReducer(offerDocument, offerDocumentActions.reset());
        expect(offerDocument.invoiceNumberProviderId).toBeNull();
        expect(offerDocument.lastIssuedInvoiceProviderId).toBeNull();
    });
});
