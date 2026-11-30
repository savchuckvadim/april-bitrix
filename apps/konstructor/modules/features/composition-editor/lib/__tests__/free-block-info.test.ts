import { describe, expect, it } from 'vitest';
import liveInit from '../../../../entities/catalog/lib/__fixtures__/init-v2.live.json';
import { catalogFromInitV2, type InitV2Data } from '@/modules/entities/catalog';
import { defaultComposition, type Composition } from '@/modules/entities/composition';
import { buildCompositionSections, describeSection } from '../composition-sections.util';
import { describeFreeBlock } from '../free-block-info.util';

/**
 * Бесплатные блоки в редакторе: блоки консалтинга отмечены и закрыты с подписью,
 * «2 заключения» и «устные консультации» без консалтинга закрыты, остальные
 * свободны. Вес комплекта секция не меняет.
 */
const catalog = catalogFromInitV2(liveInit as unknown as InitV2Data);
const KB = 'bcaonsalting';

const compositionFor = (complect: string, overrides: Partial<Composition> = {}): Composition => ({
    ...defaultComposition(catalog.complects.byCode[complect]!),
    ...overrides,
});
const withFree = (composition: Composition, ...codes: string[]): Composition => ({
    ...composition,
    freeBlocks: [...composition.freeBlocks, ...codes.filter(code => !composition.freeBlocks.includes(code))],
});

describe('describeFreeBlock', () => {
    it('без наполнения ничего не закрыто и не подписано', () => {
        expect(describeFreeBlock(null, KB)).toEqual({ locked: false, note: null });
    });

    it('обычные блоки и база знаний без консалтинга переключаются свободно', () => {
        const buh = compositionFor('buh');
        expect(describeFreeBlock(buh, 'praim')).toEqual({ locked: false, note: null });
        expect(describeFreeBlock(buh, KB)).toEqual({ locked: false, note: null });
        expect(describeFreeBlock(compositionFor('expert'), KB)).toEqual({ locked: false, note: null });
    });

    it('«Правовой консалтинг»: три блока отмечены, закрыты, с подписью', () => {
        const premium = withFree(compositionFor('buh', { consalting: 'pkpremium' }), 'twoconsalting', 'orallyconsalting');
        for (const code of [KB, 'twoconsalting', 'orallyconsalting']) {
            expect(describeFreeBlock(premium, code)).toEqual({ locked: true, note: 'входит в Правовой консалтинг' });
        }
    });

    it('«Советы экспертов»: база знаний и устные консультации с подписью, 2 заключения закрыты без неё', () => {
        const sovex = withFree(compositionFor('buh', { consalting: 'sovex' }), 'orallyconsalting');
        expect(describeFreeBlock(sovex, KB)).toEqual({ locked: true, note: 'входит в Советы экспертов' });
        expect(describeFreeBlock(sovex, 'orallyconsalting')).toEqual({
            locked: true,
            note: 'входит в Советы экспертов',
        });
        expect(describeFreeBlock(sovex, 'twoconsalting')).toEqual({ locked: true, note: 'только с консалтингом' });
    });

    it('без консалтинга «2 заключения» и «устные консультации» закрыты', () => {
        const expert = compositionFor('expert');
        expect(describeFreeBlock(expert, 'twoconsalting')).toEqual({ locked: true, note: 'только с консалтингом' });
        // устные консультации по умолчанию комплекта: отмечены, но закрыты
        const pro = compositionFor('companyPro');
        expect(pro.freeBlocks).toContain('orallyconsalting');
        expect(describeFreeBlock(pro, 'orallyconsalting')).toEqual({ locked: true, note: 'входит в комплект' });
    });

    it('без правил закрытых блоков нет, подпись у блоков консалтинга остаётся', () => {
        const free = withFree(compositionFor('buh', { consalting: 'pkpremium', mode: 'free' }), 'twoconsalting');
        expect(describeFreeBlock(free, 'twoconsalting')).toEqual({
            locked: false,
            note: 'входит в Правовой консалтинг',
        });
        expect(describeFreeBlock({ ...free, consalting: null }, 'orallyconsalting')).toEqual({
            locked: false,
            note: null,
        });
    });
});

describe('категория бесплатных блоков', () => {
    const sections = buildCompositionSections(catalog);
    const free = sections.find(section => section.kind === 'freeBlock')!;

    it('порядок: инфоблоки, ЭР напротив пакетов ЭР, бесплатные блоки напротив Legal Tech', () => {
        expect(sections.map(section => section.code)).toEqual(['npa', 'la', 'c', 'sp', 'er', 'per', 'freeBlocks', 'lt']);
    });

    it('название группы каталога, все блоки группы, включая консалтинговые', () => {
        expect(free.title).toBe('Без дополнительной оплаты');
        expect(free.items.map(item => item.code)).toEqual(
            expect.arrayContaining(['praim', KB, 'twoconsalting', 'orallyconsalting']),
        );
    });

    it('вес не показывается ни меткой, ни суммой, даже когда веса включены', () => {
        const composition = withFree(
            compositionFor('buh', { consalting: 'pkpremium' }),
            'twoconsalting',
            'orallyconsalting',
        );
        const view = describeSection(free, composition, true);
        expect(view.weight).toBeNull();
        expect(view.items.every(item => item.mark === null)).toBe(true);
        expect(view.checkedItems.map(item => item.code)).toEqual(
            expect.arrayContaining(['praim', KB, 'twoconsalting', 'orallyconsalting']),
        );
    });

    it('у каждого блока есть описание закрытости', () => {
        const view = describeSection(free, compositionFor('buh', { consalting: 'sovex' }), false);
        const byCode = (code: string) => view.items.find(item => item.code === code)!;
        expect(byCode(KB).freeBlock).toEqual({ locked: true, note: 'входит в Советы экспертов' });
        expect(byCode('praim').freeBlock).toEqual({ locked: false, note: null });
    });

    it('у обычных категорий описания бесплатного блока нет', () => {
        const npa = describeSection(sections.find(section => section.code === 'npa')!, compositionFor('buh'), true);
        expect(npa.items.every(item => item.freeBlock === null)).toBe(true);
    });

    it('бесплатные ЭР в категорию ЭР по-прежнему не попадают', () => {
        const er = sections.find(section => section.code === 'er')!;
        expect(er.items.map(item => item.code)).not.toContain('erbuh');
    });
});
