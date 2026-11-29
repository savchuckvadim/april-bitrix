import { describe, expect, it } from 'vitest';
import liveInit from '../../../catalog/lib/__fixtures__/init-v2.live.json';
import { catalogFromInitV2, type InitV2Data } from '../../../catalog';
import { FREEBLOCK_INDEX_TO_CODE, LEGACY_FREEBLOCK_ALIASES } from '../../../catalog/lib/legacy-codes';
import { defaultComposition, normalizeComposition } from '../../../composition';
import { buildComplectGroups } from '../build-complect-groups';

/**
 * В КП бесплатные блоки из старых слепков печатались кодом
 * («bcaonsalting_free», «ltsemi_free») вместо названия: таблица легаси-индексов
 * давала коды, которых нет в каталоге.
 */
const catalog = catalogFromInitV2(liveInit as unknown as InitV2Data);

describe('бесплатные блоки в документе — названиями', () => {
    it('каждый код таблицы легаси-индексов после алиасов есть в каталоге', () => {
        // «ПК Премиум: База знаний» (pbcaonsalting) читается как общая база знаний bcaonsalting
        const missing = FREEBLOCK_INDEX_TO_CODE.map(code => LEGACY_FREEBLOCK_ALIASES[code] ?? code).filter(
            code => !catalog.infoblocks[code],
        );
        expect(missing).toEqual([]);
    });

    it('слепок со старыми кодами: после восстановления — название каталога, без кодов', () => {
        const complect = catalog.complects.prof[0]!;
        const composition = normalizeComposition({
            ...defaultComposition(complect),
            freeBlocks: ['bhome', 'bcaonsalting_free', 'ltsemi_free', 'bcaonsalting'],
        });
        expect(composition.freeBlocks).toEqual(['bhome', 'bcaonsalting', 'ltsemi']);

        const names = buildComplectGroups(catalog, composition)
            .flatMap(group => group.value)
            .map(block => block.name);
        expect(names).toContain(catalog.infoblocks['bcaonsalting']!.name);
        expect(names).toContain(catalog.infoblocks['ltsemi']!.name);
        expect(names.some(name => name.endsWith('_free'))).toBe(false);
    });

    it('ПК Премиум: база знаний в документе одна, названием каталога', () => {
        const base = defaultComposition(catalog.complects.byCode['buh']!);
        const composition = {
            ...base,
            consalting: 'pkpremium',
            // слепок из времён блока «ПК Премиум: База знаний»
            freeBlocks: [...base.freeBlocks, 'pbcaonsalting', 'twoconsalting'],
        };

        const restored = normalizeComposition(composition);
        const names = buildComplectGroups(catalog, restored)
            .flatMap(group => group.value)
            .map(block => block.name);
        const knowledgeBase = catalog.infoblocks['bcaonsalting']!.name;
        expect(names.filter(name => name === knowledgeBase)).toHaveLength(1);
        expect(names).not.toContain('pbcaonsalting');
    });
});
