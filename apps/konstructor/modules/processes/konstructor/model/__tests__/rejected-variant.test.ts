import { describe, expect, it } from 'vitest';
import type { RootState } from '@/modules/app/model/store';
import { COMPLECT_MODE, type ComplectMode } from '@/modules/entities/complect-variant/model/dto';
import { rejectedSaleBlocker, rejectedVariantBlocker } from '@/modules/entities/complect-variant';
import { contractGenerateBlocker } from '@/modules/entities/contract-document/lib/select-contract-units';
import { withClientType } from '@/modules/entities/document-payload/lib/__fixtures__/root-state';
import { dealProductRowsBlocker, offerBlocker, offerGenerateBlocker } from '@/modules/entities/offer-document';
import { recordOf } from '@/modules/entities/offer-document/lib/__fixtures__/variant-records';
import { rootStateWithVariants } from '@/modules/entities/offer-document/lib/__fixtures__/variants-state';
import { supplyReportBlocker } from '@/modules/entities/supply-report-document';
import { selectInvoiceIssueBlocker } from '@/modules/features/invoice-issue/model/invoice-issue.selectors';

/**
 * Отклонённый вариант не продаётся (решение владельца 01.01.2027): с ним на экране
 * документы и товары сделки закрыты, пока его не вернут в работу.
 */

const REJECTED = 201;
const FIRST = 202;
const SECOND = 203;
const { compare, single_contract: single, multi_contract: multi } = COMPLECT_MODE;

const saleOf = (mode: ComplectMode, ids: number[], stage = 'REJECTED', open: number | null = REJECTED): RootState =>
    withClientType(
        rootStateWithVariants(
            ids.map((id, index) => recordOf(index + 1, id, 'ur')),
            [
                { id: REJECTED, title: 'Бухгалтеру', stageId: `DT1:${stage}` },
                { id: FIRST, title: 'Юристу', stageId: 'DT1:DRAFT' },
                { id: SECOND, title: 'Кадровику', stageId: 'DT1:OFFER' },
            ],
            undefined,
            { mode, openVariantSmartId: open },
        ),
        'commerc',
    );
const invoiceBlocker = (state: RootState) =>
    selectInvoiceIssueBlocker(state, { includeGeneral: true, alternativeIds: [] });
/** Документы и товары, которые идут по режиму сделки. */
const saleBlockers = (state: RootState) => [
    contractGenerateBlocker(state),
    supplyReportBlocker(state),
    dealProductRowsBlocker(state),
];

const RETURN_IT =
    'Вариант «Бухгалтеру» отклонён. Чтобы работать с ним, верните его в работу: «Варианты», кнопка «Вернуть»';
const OPEN_OTHER =
    'Вариант «Бухгалтеру» отклонён. Откройте вариант «Юристу» или верните его в работу: «Варианты», кнопка «Вернуть»';

describe('на экране отклонённый вариант', () => {
    it.each([compare, single, multi])('других нет, режим %s: всё закрыто, сказано, как вернуть', mode => {
        const state = saleOf(mode, [REJECTED]);

        expect(saleBlockers(state)).toEqual([RETURN_IT, RETURN_IT, RETURN_IT]);
        expect(offerGenerateBlocker(state, 'pdf')).toBe(RETURN_IT);
    });

    it('продаётся открытый вариант: остальные ему не замена', () => {
        expect(saleBlockers(saleOf(compare, [REJECTED, FIRST, SECOND]))).toEqual([RETURN_IT, RETURN_IT, RETURN_IT]);
    });

    it.each([single, multi])('продаются все (%s), незакрытый один: назван он', mode => {
        expect(saleBlockers(saleOf(mode, [REJECTED, FIRST]))).toEqual([OPEN_OTHER, OPEN_OTHER, OPEN_OTHER]);
    });

    it('продаются все, незакрытых два: договор, отчёт и сделка идут по ним, КП и счёт закрыты', () => {
        const state = saleOf(multi, [REJECTED, FIRST, SECOND]);

        expect(saleBlockers(state)).toEqual([null, null, null]);
        expect(offerGenerateBlocker(state, 'pdf')).toBe(RETURN_IT);
        expect(rejectedVariantBlocker(state)).toBe(RETURN_IT);
    });

    it('счёт закрыт той же причиной', () => {
        const withRejected = invoiceBlocker(saleOf(compare, [REJECTED]));
        const withDraft = invoiceBlocker(saleOf(compare, [REJECTED], 'DRAFT'));

        expect(withRejected).toBe(RETURN_IT);
        expect(withDraft).not.toBe(RETURN_IT);
    });

    it('посмотреть КП можно: превью не закрыто', () => {
        expect(offerBlocker(saleOf(compare, [REJECTED]), 'pdf')).toBeNull();
    });
});

describe('запрет касается только отклонённых', () => {
    it.each(['DRAFT', 'OFFER', 'SUPPLY', 'SUCCESS', 'FAILED'])('стадия %s: можно', stage => {
        const state = saleOf(compare, [REJECTED, FIRST], stage);

        expect(saleBlockers(state)).toEqual([null, null, null]);
        expect(offerGenerateBlocker(state, 'pdf')).toBeNull();
    });

    it('вариант не открыт: сборка на экране сама по себе', () => {
        const state = saleOf(compare, [REJECTED, FIRST], 'REJECTED', null);

        expect(rejectedVariantBlocker(state)).toBeNull();
        expect(rejectedSaleBlocker(state)).toBeNull();
    });
});
