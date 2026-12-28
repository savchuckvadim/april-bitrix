import { describe, expect, it } from 'vitest';
import { withIncludedConsalting } from '../../../catalog/lib/__fixtures__/included-consalting';
import type { Composition } from '../../../composition';
import type { RowRole } from '../../../row-set';
import { catalog as baseCatalog, compositionOf, garantRowOf, syncedGeneral } from '../__fixtures__/two-garant-set';
import { buildDocBody } from '../build-doc-body';

/**
 * Консалтинг в документах: горячая линия и одна услуга набора. Входящая в
 * комплект услуга печатается без строки с ценой, платный «Премиум» её заменяет.
 */
const catalog = withIncludedConsalting(baseCatalog, { buh: ['hotline'], ur: ['hotline', 'sovex'] });

const row = (key: string, role: RowRole, code: string, patch: Partial<Composition> = {}) =>
    garantRowOf(key, role, code, compositionOf(code, { consalting: null, ...patch }));

const documentOf = (rows: ReturnType<typeof row>[]) => {
    const general = syncedGeneral(rows);
    const body = buildDocBody({ catalog, general, alternative: [] });
    if (!body) throw new Error('документ не собрался');
    const consulting = (groups: typeof body.complect) =>
        groups.find(group => group.type === 'consulting')?.value.map(item => item.code) ?? [];
    return {
        printed: consulting(body.complect),
        sections: (body.complects ?? []).map(section => consulting(section.complect)),
        paidRows: general.rows.filter(item => item.productType === 'consalting').length,
    };
};

describe('консалтинг комплекта в документе', () => {
    it('входящие «Советы экспертов» печатаются, строки с ценой у них нет', () => {
        expect(documentOf([row('general_main', 'main', 'ur')])).toMatchObject({
            printed: ['hotline', 'sovex'],
            paidRows: 0,
        });
    });

    it('платный «Премиум» заменяет входящую услугу и стоит строкой с ценой', () => {
        expect(documentOf([row('general_main', 'main', 'ur', { consalting: 'pkpremium' })])).toMatchObject({
            printed: ['hotline', 'pkpremium'],
            paidRows: 1,
        });
    });

    it('комплект без консалтинга: одна горячая линия', () => {
        expect(documentOf([row('general_main', 'main', 'buh')]).printed).toEqual(['hotline']);
    });

    it('услуга входит во второй комплект набора: в общем составе она есть, в разделах — у своего комплекта', () => {
        const { printed, sections } = documentOf([
            row('general_main', 'main', 'buh'),
            row('general_additional', 'additional', 'ur'),
        ]);
        expect(printed).toEqual(['hotline', 'sovex']);
        expect(sections).toEqual([['hotline'], ['hotline', 'sovex']]);
    });
});
