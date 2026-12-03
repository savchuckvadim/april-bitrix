import { describe, expect, it } from 'vitest';
import { checkPresentationData } from '../data/check-presentation';
import { isConcurentsItem, pickReportItems } from './check-presentation.items';

/**
 * Какие пункты рисует форма: вся форма по порядку или — в окне «Осталось
 * заполнить» — только переданный снимок пустых на момент открытия.
 */
describe('pickReportItems', () => {
    it('без списка — все пункты по порядку набора', () => {
        const shuffled = [...checkPresentationData].reverse();

        expect(pickReportItems(shuffled).map(item => item.code)).toEqual(
            checkPresentationData.map(item => item.code),
        );
    });

    it('со списком — только эти пункты, в порядке формы, а не списка', () => {
        expect(
            pickReportItems(checkPresentationData, [
                'op_xvost_decision_way',
                'op_xvost_desire',
            ]).map(item => item.code),
        ).toEqual(['op_xvost_desire', 'op_xvost_decision_way']);
    });

    it('пустой список — ни одного пункта', () => {
        expect(pickReportItems(checkPresentationData, [])).toEqual([]);
    });
});

describe('isConcurentsItem', () => {
    it('блок «Конкуренты» — только у пункта «С какой системой работает»', () => {
        expect(
            checkPresentationData
                .filter(isConcurentsItem)
                .map(item => item.code),
        ).toEqual(['op_5k_competitor']);
    });
});
