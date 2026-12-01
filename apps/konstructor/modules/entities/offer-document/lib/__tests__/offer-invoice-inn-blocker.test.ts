import { describe, expect, it } from 'vitest';
import type { RootState } from '@/modules/app/model/store';
import { bxrqActions, bxrqReducer } from '../../../bx-rq/model/BxRqSlice';
import {
    CONTRACT_RQ_GROUP,
    RQ_TYPE,
    type RqBundle,
    type RqRecord,
} from '../../../bx-rq/model/types';
import { withClientType, type ClientTypeItemCode } from '../../../document-payload/lib/__fixtures__/root-state';
import { offerDocumentActions, offerDocumentReducer } from '../../model/OfferDocumentSlice';
import { recordOf, variantItems } from '../__fixtures__/variant-records';
import { rootStateWithVariants, rootStateWithVariantsAndTemplate } from '../__fixtures__/variants-state';
import { offerBlocker, offerGenerateBlocker, offerRequestBlocker } from '../build-offer-request';
import { CLIENT_TYPE_REQUIRED_BLOCKER } from '../client-type.util';
import {
    INVOICE_INN_INVALID_BLOCKER,
    INVOICE_INN_REQUIRED_BLOCKER,
    selectInvoiceInnMissing,
    selectInvoiceInnProblem,
    selectInvoiceInnProblemIgnoringPermission,
} from '../invoice-inn.util';

const INN = '7707083893';

const wordState = (clientType: ClientTypeItemCode | null = 'commerc'): RootState =>
    withClientType(rootStateWithVariantsAndTemplate([recordOf(1, 102, 'buh')], variantItems), clientType);

const pdfState = (): RootState =>
    withClientType(rootStateWithVariants([recordOf(1, 102, 'buh')], variantItems), 'commerc');

/** Ответ «Сделать счёт?» — да. */
const withInvoice = (state: RootState): RootState => ({
    ...state,
    offerDocument: offerDocumentReducer(
        state.offerDocument,
        offerDocumentActions.setDefaults({
            recipient: state.offerDocument.recipient,
            invoice: { needGeneralInvoice: true },
        }),
    ),
});

const rq = (inn: string): RqRecord =>
    ({
        bx_id: 1,
        type: RQ_TYPE.ORGANIZATION,
        fields: [
            {
                type: 'string',
                name: 'ИНН',
                value: inn,
                code: 'inn',
                isRequired: false,
                includes: [RQ_TYPE.ORGANIZATION],
                group: CONTRACT_RQ_GROUP.RQ,
                isActive: true,
                isDisable: false,
                order: 1,
            },
        ],
    }) as unknown as RqRecord;

/** У компании сохранён реквизит организации с таким ИНН, он текущий. */
const withRequisite = (state: RootState, inn: string): RootState => {
    const template = (type: RQ_TYPE) => ({ bx_id: -1, type, fields: [] }) as unknown as RqRecord;
    const empty = (type: RQ_TYPE) => ({ items: [template(type)], default: template(type) });
    const bundle = {
        [RQ_TYPE.ORGANIZATION]: { items: [rq(inn)], default: template(RQ_TYPE.ORGANIZATION) },
        [RQ_TYPE.IP]: empty(RQ_TYPE.IP),
        [RQ_TYPE.FIZ]: empty(RQ_TYPE.FIZ),
        current: null,
    } as unknown as RqBundle;
    const fetched = bxrqReducer(state.bxrq, bxrqActions.setFetched({ bxrq: bundle }));
    return {
        ...state,
        bxrq: bxrqReducer(
            fetched,
            bxrqActions.setCurrentRqItems({ clientType: RQ_TYPE.ORGANIZATION, currentRqId: 1 }),
        ),
    };
};

describe('счёт требует ИНН клиента в текущем реквизите', () => {
    it('счёт просят, реквизита нет — формирование закрыто у Word и PDF одним текстом', () => {
        expect(offerGenerateBlocker(withInvoice(wordState()), 'word')).toBe(INVOICE_INN_REQUIRED_BLOCKER);
        expect(offerGenerateBlocker(withInvoice(pdfState()), 'pdf')).toBe(INVOICE_INN_REQUIRED_BLOCKER);
    });

    it('реквизит есть, но ИНН в нём пуст — формирование закрыто', () => {
        const state = withRequisite(withInvoice(wordState()), '  ');
        expect(offerGenerateBlocker(state, 'word')).toBe(INVOICE_INN_REQUIRED_BLOCKER);
        expect(selectInvoiceInnMissing(state)).toBe(true);
    });

    it('ИНН в реквизите с опечаткой (не сходится контрольная сумма) — формирование закрыто своим текстом', () => {
        const state = withRequisite(withInvoice(wordState()), '7707083894');
        expect(offerGenerateBlocker(state, 'word')).toBe(INVOICE_INN_INVALID_BLOCKER);
        expect(offerGenerateBlocker(withRequisite(withInvoice(pdfState()), '7707083894'), 'pdf')).toBe(
            INVOICE_INN_INVALID_BLOCKER,
        );
        expect(selectInvoiceInnProblem(state)).toBe('invalid');
        // в шапке ИНН есть: подсвечивать «Записать ИНН» нечего
        expect(selectInvoiceInnMissing(state)).toBe(false);
    });

    it('в реквизите есть ИНН — счёт формируется', () => {
        const state = withRequisite(withInvoice(wordState()), INN);
        expect(offerGenerateBlocker(state, 'word')).toBeNull();
        expect(offerGenerateBlocker(withRequisite(withInvoice(pdfState()), INN), 'pdf')).toBeNull();
        expect(selectInvoiceInnMissing(state)).toBe(false);
    });

    it('счёт разрешили без ИНН: формирование открыто, шапка не подсвечивает, окно счёта видит проблему', () => {
        const allowed = (state: RootState): RootState => ({
            ...state,
            offerDocument: offerDocumentReducer(state.offerDocument, offerDocumentActions.setInvoiceWithoutInn(true)),
        });
        const missing = allowed(withInvoice(wordState()));
        expect(offerGenerateBlocker(missing, 'word')).toBeNull();
        expect(offerGenerateBlocker(allowed(withInvoice(pdfState())), 'pdf')).toBeNull();
        expect(selectInvoiceInnMissing(missing)).toBe(false);
        expect(selectInvoiceInnProblemIgnoringPermission(missing)).toBe('missing');

        const invalid = allowed(withRequisite(withInvoice(wordState()), '7707083894'));
        expect(offerGenerateBlocker(invalid, 'word')).toBeNull();
        expect(selectInvoiceInnProblemIgnoringPermission(invalid)).toBe('invalid');
    });

    it('КП без счёта ИНН не требует', () => {
        expect(offerGenerateBlocker(wordState(), 'word')).toBeNull();
        expect(selectInvoiceInnMissing(wordState())).toBe(false);
    });

    it('превью счётом без ИНН не закрывается', () => {
        expect(offerRequestBlocker(withInvoice(wordState()))).toBeNull();
        expect(offerBlocker(withInvoice(pdfState()), 'pdf')).toBeNull();
    });

    it('тип клиента спрашивается раньше ИНН', () => {
        expect(offerGenerateBlocker(withInvoice(wordState(null)), 'word')).toBe(CLIENT_TYPE_REQUIRED_BLOCKER);
    });
});
