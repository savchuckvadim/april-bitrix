import { describe, expect, it } from 'vitest';
import { buildSaleSourceOptions } from './sale-source-options';

/** Отметка источника: ручная сильнее предвыбора по презентации. */
const SOURCES = [
    { code: 'law_forum', title: 'Юрфорум', types: ['presentation', 'sale'] },
    { code: 'sale_src_xo', title: 'ХО', types: ['sale'] },
];

describe('buildSaleSourceOptions', () => {
    it('предвыбор отмечает источник и помечает, откуда он', () => {
        expect(
            buildSaleSourceOptions({
                sources: SOURCES,
                overrides: {},
                preset: ['law_forum'],
            }),
        ).toEqual([
            { code: 'law_forum', title: 'Юрфорум', checked: true, isPreset: true },
            { code: 'sale_src_xo', title: 'ХО', checked: false, isPreset: false },
        ]);
    });

    it('ручная отметка сильнее предвыбора — в обе стороны', () => {
        const options = buildSaleSourceOptions({
            sources: SOURCES,
            overrides: { law_forum: false, sale_src_xo: true },
            preset: ['law_forum'],
        });
        expect(options.map(option => option.checked)).toEqual([false, true]);
    });
});
