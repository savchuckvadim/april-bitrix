import { describe, expect, it } from 'vitest';
import type { InfoblockListItem } from '@/modules/entities/garant/infoblock/model';
import { calculateTotalWeight, checkWeightMatch, type WeightGroupInfo } from './weight.utils';

const block = (id: string, weight: string, extra: Partial<InfoblockListItem> = {}): InfoblockListItem =>
    ({ id, weight, group_id: 'g-main', isFree: false, ...extra }) as InfoblockListItem;

const groups: WeightGroupInfo[] = [
    { id: 'g-main', code: 'main', type: 'infoblocks', productType: 'garant' },
    { id: 'g-lt', code: 'lt', type: 'lt', productType: 'lt' },
    { id: 'g-cons', code: 'cons', type: 'consalting', productType: 'consalting' },
    { id: 'g-star', code: 'star', type: 'infoblocks', productType: 'garant' },
];

describe('calculateTotalWeight', () => {
    const all = [
        block('1', '1'),
        block('2', '1.5'),
        block('3', '1', { group_id: 'g-lt' }),
        block('4', '1', { group_id: 'g-cons' }),
        block('5', '1', { group_id: 'g-star' }),
        block('6', '1', { isFree: true }),
    ];

    it('не считает LT, консалтинг, СТАР и бесплатные блоки', () => {
        const total = calculateTotalWeight(new Set(['1', '2', '3', '4', '5', '6']), all, groups);
        expect(total).toBe(2.5);
    });

    it('без групп отсекает только бесплатные', () => {
        expect(calculateTotalWeight(new Set(['1', '3', '6']), all)).toBe(2);
    });

    it('блок внутри выбранного пакета весит 0', () => {
        const pkg = block('p', '2', { isPackage: true });
        const inPkg = block('7', '1', { packages: [pkg] });
        expect(calculateTotalWeight(new Set(['p', '7']), [pkg, inPkg], groups)).toBe(2);
    });
});

describe('checkWeightMatch', () => {
    it('совпадение с допуском', () => {
        expect(checkWeightMatch(6.5, 6.5).matches).toBe(true);
        expect(checkWeightMatch(7.5, 6.5).difference).toBe(1);
    });
});
