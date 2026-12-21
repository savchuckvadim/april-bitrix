import { describe, expect, it } from 'vitest';
import { defaultComposition, type Composition, type CompositionCtx } from '@/modules/entities/composition';
import { complectFitKey, describeComplectFit, formatComplectFit } from '../complect-fit-hint.util';
import { regionsCatalog } from '../__fixtures__/regions-catalog';

/** Линейка фикстуры: Классик 1, Классик+ 1.5, Универсал 2, Универсал+ 3; rus и pr по 0.5 */
const ctxFor = (code: string): CompositionCtx => ({
    complect: regionsCatalog.complects.byCode[code]!,
    catalog: regionsCatalog,
    regionCode: 'stv',
});
const compositionOf = (code: string, patch: Partial<Composition>): Composition => ({
    ...defaultComposition(regionsCatalog.complects.byCode[code]!),
    ...patch,
});

describe('подсказка соответствия комплекта', () => {
    it('блоки подходят выбранному комплекту — подсказки нет', () => {
        const composition = compositionOf('classic', { infoblocks: ['rus', 'pr'], regions: [] });
        expect(describeComplectFit(composition, ctxFor('classic'))).toBeNull();
    });

    it('блоков много, а выбран лёгкий комплект — называет подходящий по весу', () => {
        const composition = compositionOf('classic', { infoblocks: ['rus', 'pr', 'reg'], regions: ['msk', 'stv'] });
        const hint = describeComplectFit(composition, ctxFor('classic'));
        expect(hint?.target.code).toBe('universal');
        expect(formatComplectFit(hint!)).toBe(
            'Отмеченные блоки соответствуют «Универсал», выбран «Классик»',
        );
    });

    it('блоков нет — подсказки нет, комплект остаётся без наполнения', () => {
        const composition = compositionOf('universal', { infoblocks: [], ers: [], erPackets: [], regions: [] });
        expect(describeComplectFit(composition, ctxFor('universal'))).toBeNull();
    });

    it('«Оставить» гасит подсказку для пары комплектов в этой строке', () => {
        const composition = compositionOf('classic', { infoblocks: ['rus', 'pr', 'reg'], regions: ['msk', 'stv'] });
        const hint = describeComplectFit(composition, ctxFor('classic'))!;
        expect(complectFitKey('row-1', hint)).toBe('row-1|classic|universal');
        expect(complectFitKey('row-2', hint)).not.toBe(complectFitKey('row-1', hint));
    });
});
