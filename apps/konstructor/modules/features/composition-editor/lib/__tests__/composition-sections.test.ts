import { describe, expect, it } from 'vitest';
import oldInit from '../../../../entities/catalog/lib/__fixtures__/oldinit.json';
import { catalogFromOldInit } from '@/modules/entities/catalog';
import { defaultComposition } from '@/modules/entities/composition';
import {
    buildCompositionSections,
    isSectionItemChecked,
    toggleSectionItem,
} from '../composition-sections.util';

const catalog = catalogFromOldInit(oldInit);

describe('composition sections', () => {
    const sections = buildCompositionSections(catalog);

    it('категории каталога + бесплатные блоки + Legal Tech', () => {
        const codes = sections.map(section => section.code);
        expect(codes).toEqual(
            expect.arrayContaining(['npa', 'sud', 'cons', 'spec', 'er', 'per', 'free', 'lt']),
        );
        expect(sections.every(section => section.items.length > 0)).toBe(true);
    });

    it('группа бесплатных блоков — отдельная категория с названием группы каталога и блоками без веса', () => {
        const free = sections.find(section => section.kind === 'freeBlock')!;
        expect(free.title).toBe(catalog.groups.find(group => group.type === 'free')!.name);
        expect(free.items.length).toBeGreaterThan(0);
        expect(free.items.every(item => item.weight === null)).toBe(true);
    });

    it('без группы бесплатных блоков в каталоге категории нет', () => {
        const withoutFree = { ...catalog, groups: catalog.groups.filter(group => group.type !== 'free') };
        expect(buildCompositionSections(withoutFree).some(section => section.kind === 'freeBlock')).toBe(false);
    });

    it('бесплатный блок отмечен, если он в составе; переключение — действие toggleFreeBlock', () => {
        const composition = { ...defaultComposition(catalog.complects.prof[0]!), freeBlocks: ['praim'] };
        expect(isSectionItemChecked(composition, 'freeBlock', 'praim')).toBe(true);
        expect(isSectionItemChecked(composition, 'freeBlock', 'bhome')).toBe(false);
        expect(toggleSectionItem('freeBlock', 'bhome', true)).toEqual({
            kind: 'toggleFreeBlock',
            code: 'bhome',
            checked: true,
        });
    });

    it('пакет ЭР — свой вид, ЭР — свой', () => {
        expect(sections.find(section => section.code === 'per')?.kind).toBe(
            'erPacket',
        );
        expect(sections.find(section => section.code === 'er')?.kind).toBe('er');
    });

    it('отметки читаются из наполнения комплекта по умолчанию', () => {
        const complect = catalog.complects.prof[0]!;
        const composition = defaultComposition(complect);
        const npa = sections.find(section => section.code === 'npa')!;
        const checked = npa.items.filter(item =>
            isSectionItemChecked(composition, npa.kind, item.code),
        );
        expect(checked.length).toBe(
            npa.items.filter(item => composition.infoblocks.includes(item.code))
                .length,
        );
    });

    it('переключение даёт действие движка правил нужного вида', () => {
        expect(toggleSectionItem('erPacket', 'perur', true)).toEqual({
            kind: 'toggleErPacket',
            code: 'perur',
            checked: true,
        });
    });
});
