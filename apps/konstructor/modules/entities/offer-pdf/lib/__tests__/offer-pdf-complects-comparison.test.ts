import { describe, expect, it } from 'vitest';
import type { RootState } from '@/modules/app/model/store';
import {
    comparisonRowOf,
    compositionOf,
    syncedAlternative,
} from '../../../document-payload/lib/__fixtures__/two-garant-set';
import { offerDocumentActions, offerDocumentReducer, selectOfferRequestInvoice } from '../../../offer-document';
import { recordOf, variantItems } from '../../../offer-document/lib/__fixtures__/variant-records';
import { oneGarantGeneral, rootStateWithVariants } from '../../../offer-document/lib/__fixtures__/variants-state';
import type { RowSet } from '../../../row-set';
import { offerPdfActions, offerPdfReducer } from '../../model/OfferPdfSlice';
import { OFFER_PDF_DEFAULT_SETTINGS, type OfferPdfSettings } from '../../model/types';
import { buildOfferPdfGenerateRequest } from '../build-offer-pdf-request';
import { COMPLECTS_COMPARISON_HINTS } from '../offer-pdf-comparison';
import { offerPdfRequestKey } from '../offer-pdf-request-key';
import { offerPdfForLibrary, offerPdfForSnapshot } from '../offer-pdf-snapshot.util';
import { normalizeOfferPdfStyle } from '../offer-pdf-storage';

/** Настройка «Таблица сравнения комплектов»: поля запроса КП и участника, хранение вместе с настройками PDF. */

const OPEN = 101;
const SECOND = 102;

const requestOf = (state: RootState, settings: Partial<OfferPdfSettings>) => {
    const request = buildOfferPdfGenerateRequest(state, {
        templateCode: 'classic',
        palette: null,
        settings: { ...OFFER_PDF_DEFAULT_SETTINGS, ...settings },
        letter: { appeal: '', text: '' },
        documentNumber: '',
    });
    if (!request) throw new Error('PDF-запрос не собрался');
    return request;
};

const alternativeSet = (setId: string): RowSet =>
    syncedAlternative(setId, [comparisonRowOf(`${setId}_row`, setId, 'ur', compositionOf('ur'))]);

/** Открытый вариант с одним набором для сравнения */
const setState = (): RootState => {
    const state = rootStateWithVariants([recordOf(1, OPEN, 'buh')], variantItems, oneGarantGeneral(), {
        openVariantSmartId: OPEN,
    });
    return { ...state, rowSet: { ...state.rowSet, alternative: [alternativeSet('alt_1')] } };
};

/** Два варианта без наборов для сравнения, открыт первый */
const variantsState = (): RootState =>
    rootStateWithVariants([recordOf(1, OPEN, 'buh'), recordOf(2, SECOND, 'ur')], variantItems, oneGarantGeneral(), {
        openVariantSmartId: OPEN,
    });

const keyOf = (state: RootState, settings: Partial<OfferPdfSettings>): string =>
    offerPdfRequestKey(requestOf(state, settings));

describe('PDF-запрос: общий набор и набор для сравнения', () => {
    it('выключено — полей таблицы нет ни у КП, ни у варианта', () => {
        const request = requestOf(setState(), { complectsComparison: false });
        expect(request).not.toHaveProperty('complectsComparison');
        expect(request.variants?.[0]).not.toHaveProperty('complectsComparison');
        expect(request).not.toHaveProperty('alternativeComplects');
    });

    it('включено — две стороны и наполнение второго комплекта, у КП и у варианта одинаковые', () => {
        const request = requestOf(setState(), { complectsComparison: true });
        expect(request.complectsComparison).toHaveLength(2);
        expect(request.alternativeComplects?.map(item => item.setNumber)).toEqual([1]);
        const [open] = request.variants ?? [];
        expect(request.variants).toHaveLength(1);
        expect(open?.complectsComparison).toEqual(request.complectsComparison);
        expect(open?.alternativeComplects).toEqual(request.alternativeComplects);
        // настройка — поле верхнего уровня, в settings бэка её нет
        expect(request.settings).not.toHaveProperty('complectsComparison');
    });

    it('строки и наборы КП остаются прежними', () => {
        const off = JSON.parse(keyOf(setState(), {})) as Record<string, unknown>;
        const on = JSON.parse(keyOf(setState(), { complectsComparison: true })) as Record<string, unknown>;
        expect(on.rows).toEqual(off.rows);
        expect(on.sets).toEqual(off.sets);
        expect(on.total).toEqual(off.total);
    });

    it('переключение меняет ключ превью, повторная сборка его не меняет', () => {
        const on = keyOf(setState(), { complectsComparison: true });
        expect(on).not.toBe(keyOf(setState(), {}));
        expect(keyOf(setState(), { complectsComparison: true })).toBe(on);
    });
});

describe('PDF-запрос: два варианта сделки', () => {
    it('выключено — второго варианта в КП нет', () => {
        const request = requestOf(variantsState(), {});
        expect(request).not.toHaveProperty('complectsComparison');
        expect(request.sets.alternative).toEqual([]);
        expect(request.rows.every(row => row.type === 'general')).toBe(true);
    });

    it('включено — второй вариант входит набором для сравнения: строки, набор, наполнение', () => {
        const request = requestOf(variantsState(), { complectsComparison: true });
        expect(request.complectsComparison).toHaveLength(2);
        expect(request.sets.alternative).toHaveLength(1);
        const alternativeRows = request.rows.filter(row => row.type === 'alternative');
        expect(alternativeRows.length).toBeGreaterThan(0);
        expect(new Set(alternativeRows.map(row => row.setId))).toEqual(new Set([1]));
        expect(request.alternativeComplects?.map(item => item.setNumber)).toEqual([1]);
        // главная строка документа одна, у открытого варианта
        expect(request.rows.filter(row => row.id === 0).map(row => row.type)).toEqual(['general']);
    });

    it('участник остаётся один, открытый, и поля у него те же', () => {
        const request = requestOf(variantsState(), { complectsComparison: true });
        expect(request.variants?.map(variant => variant.variantSmartId)).toEqual([OPEN]);
        const [open] = request.variants ?? [];
        expect(open?.rows).toEqual(request.rows);
        expect(open?.sets).toEqual(request.sets);
        expect(open?.complectsComparison).toEqual(request.complectsComparison);
        expect(open?.alternativeComplects).toEqual(request.alternativeComplects);
    });

    it('итог и наполнение КП — открытого варианта, как без таблицы', () => {
        const off = JSON.parse(keyOf(variantsState(), {})) as Record<string, unknown>;
        const on = JSON.parse(keyOf(variantsState(), { complectsComparison: true })) as Record<string, unknown>;
        expect(on.total).toEqual(off.total);
        expect(on.complect).toEqual(off.complect);
        expect(on.complects).toEqual(off.complects);
    });

    it('счета на второй вариант не появляются, даже если ответ «на все товары» остался от прежней сборки', () => {
        const state = variantsState();
        const offerDocument = [
            offerDocumentActions.setInvoiceAnswer({ answer: 'needGeneralInvoice', value: true }),
            offerDocumentActions.setInvoiceAnswer({ answer: 'needManyInvoices', value: true }),
        ].reduce(offerDocumentReducer, state.offerDocument);
        expect(selectOfferRequestInvoice({ ...state, offerDocument })).toMatchObject({
            needGeneralInvoice: true,
            needManyInvoices: false,
        });
    });

    it('сравнивать нечего — настройка включена, а запрос прежний', () => {
        const single = rootStateWithVariants([recordOf(1, OPEN, 'buh')], variantItems, oneGarantGeneral(), {
            openVariantSmartId: OPEN,
        });
        expect(keyOf(single, { complectsComparison: true })).toBe(keyOf(single, {}));
    });
});

describe('настройка «Таблица сравнения комплектов» в настройках PDF', () => {
    const initial = offerPdfReducer(undefined, { type: '@@init' });
    const enabled = offerPdfReducer(initial, offerPdfActions.setSettings({ complectsComparison: true }));

    it('по умолчанию выключена; запись без поля и значение не того типа читаются как выключенное', () => {
        expect(initial.prefs.settings.complectsComparison).toBe(false);
        const valueOf = (settings: unknown): boolean => normalizeOfferPdfStyle({ settings }).settings.complectsComparison;
        expect(valueOf({ withPromo: false })).toBe(false);
        expect(valueOf({ complectsComparison: 'да' })).toBe(false);
        expect(valueOf({ complectsComparison: true })).toBe(true);
    });

    it('запоминается вместе с остальными: слепок и избранное', () => {
        expect(offerPdfForSnapshot(enabled)?.settings.complectsComparison).toBe(true);
        expect(offerPdfForLibrary(enabled)?.settings.complectsComparison).toBe(true);
    });

    it('пояснение говорит, что появится в КП', () => {
        expect(COMPLECTS_COMPARISON_HINTS.set).toContain('серым');
        expect(COMPLECTS_COMPARISON_HINTS.variant).toContain('Второй вариант');
    });
});
