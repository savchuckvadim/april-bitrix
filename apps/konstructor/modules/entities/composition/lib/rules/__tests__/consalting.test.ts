import { describe, expect, it } from 'vitest';
import liveInit from '../../../../catalog/lib/__fixtures__/init-v2.live.json';
import { catalogFromInitV2, type InitV2Data } from '../../../../catalog';
import type { Composition, CompositionCtx } from '../../../model/types';
import { defaultComposition, normalizeComposition } from '../../../model/types';
import { applyAction } from '../../apply';
import {
    consaltingFreeblocks,
    isConsaltingLockedFreeblock,
    KNOWLEDGE_BASE_FREEBLOCK,
} from '../consalting';

/**
 * Консалтинг и база знаний. По прайсу «Правовой консалтинг. Премиум» и «Советы
 * экспертов» дают ту же «Базу знаний службы правового консалтинга», что стоит в
 * бесплатных блоках комплекта, поэтому отдельного блока «Премиум: база знаний»
 * нет и в документе она одна. «Бухгалтер» держит базу знаний по умолчанию,
 * «Эксперт PRO» нет.
 */
const catalog = catalogFromInitV2(liveInit as unknown as InitV2Data);
const KB = KNOWLEDGE_BASE_FREEBLOCK;

const ctxFor = (code: string): CompositionCtx => ({
    complect: catalog.complects.byCode[code]!,
    catalog,
});
const compositionFor = (code: string, overrides: Partial<Composition> = {}): Composition => ({
    ...defaultComposition(catalog.complects.byCode[code]!),
    ...overrides,
});
const setConsalting = (composition: Composition, code: string | null) =>
    applyAction(composition, { kind: 'setConsalting', code }, ctxFor(composition.complectCode)).composition;
const countOf = (list: string[], code: string) => list.filter(item => item === code).length;

describe('комплекты каталога для проверок', () => {
    it('«Бухгалтер» держит базу знаний по умолчанию, «Эксперт PRO» нет', () => {
        expect(catalog.complects.byCode['buh']!.defaults.freeBlocks).toContain(KB);
        expect(catalog.complects.byCode['expert']!.defaults.freeBlocks).not.toContain(KB);
    });
});

describe('выбор консалтинга: база знаний без дублей', () => {
    it.each(['pkpremium', 'sovex'])('%s на комплекте с базой знаний по умолчанию: блок один', code => {
        const { freeBlocks } = setConsalting(compositionFor('buh'), code);
        expect(countOf(freeBlocks, KB)).toBe(1);
        expect(freeBlocks).not.toContain('pbcaonsalting');
    });

    it.each(['pkpremium', 'sovex'])('%s на комплекте без базы знаний: блок добавляется один раз', code => {
        const { freeBlocks } = setConsalting(compositionFor('expert'), code);
        expect(countOf(freeBlocks, KB)).toBe(1);
        expect(freeBlocks).not.toContain('pbcaonsalting');
    });

    it('«Правовой консалтинг» добавляет 2 заключения и устные консультации, «Советы экспертов» только устные', () => {
        const premium = setConsalting(compositionFor('expert'), 'pkpremium').freeBlocks;
        expect(premium).toEqual(expect.arrayContaining([KB, 'twoconsalting', 'orallyconsalting']));
        const sovex = setConsalting(compositionFor('expert'), 'sovex').freeBlocks;
        expect(sovex).toEqual(expect.arrayContaining([KB, 'orallyconsalting']));
        expect(sovex).not.toContain('twoconsalting');
    });

    it('«Советы экспертов» убирают 2 заключения, пришедшие от прежнего выбора', () => {
        const premium = setConsalting(compositionFor('expert'), 'pkpremium');
        const sovex = setConsalting(premium, 'sovex');
        expect(sovex.consalting).toBe('sovex');
        expect(sovex.freeBlocks).not.toContain('twoconsalting');
        expect(countOf(sovex.freeBlocks, KB)).toBe(1);
    });
});

describe('снятие консалтинга', () => {
    it('база знаний по умолчанию комплекта остаётся, платные блоки консалтинга уходят', () => {
        const premium = setConsalting(compositionFor('buh'), 'pkpremium');
        const cleared = setConsalting(premium, null);
        expect(cleared.consalting).toBeNull();
        expect(cleared.freeBlocks).toContain(KB);
        expect(cleared.freeBlocks).not.toContain('twoconsalting');
        expect(cleared.freeBlocks).not.toContain('orallyconsalting');
        expect(cleared.freeBlocks).toEqual(compositionFor('buh').freeBlocks);
    });

    it('базы знаний нет в умолчаниях комплекта: уходит вместе с консалтингом', () => {
        const expertDefaults = compositionFor('expert').freeBlocks;
        for (const code of ['pkpremium', 'sovex']) {
            const cleared = setConsalting(setConsalting(compositionFor('expert'), code), null);
            expect(cleared.freeBlocks).toEqual(expertDefaults);
        }
    });

    it('смена консалтинга на комплекте с базой знаний оставляет её на месте', () => {
        const premium = setConsalting(compositionFor('buh'), 'pkpremium');
        const sovex = setConsalting(premium, 'sovex');
        expect(countOf(sovex.freeBlocks, KB)).toBe(1);
        expect(sovex.freeBlocks).not.toContain('twoconsalting');
    });

    it('устные консультации по умолчанию комплекта остаются после снятия консалтинга', () => {
        const proDefaults = compositionFor('companyPro').freeBlocks;
        expect(proDefaults).toContain('orallyconsalting');
        for (const code of ['pkpremium', 'sovex']) {
            const cleared = setConsalting(setConsalting(compositionFor('companyPro'), code), null);
            expect(cleared.freeBlocks).toEqual(expect.arrayContaining(proDefaults));
            expect(cleared.freeBlocks).not.toContain('twoconsalting');
        }
    });

    it('без прежнего консалтинга выбранная вручную база знаний не снимается', () => {
        const manual = compositionFor('expert', {
            freeBlocks: [...compositionFor('expert').freeBlocks, KB],
        });
        expect(setConsalting(manual, null).freeBlocks).toContain(KB);
    });
});

describe('галочки бесплатных блоков под консалтингом', () => {
    const toggle = (composition: Composition, code: string, checked: boolean) =>
        applyAction(
            composition,
            { kind: 'toggleFreeBlock', code, checked },
            ctxFor(composition.complectCode),
        );

    it('без консалтинга базу знаний переключают свободно', () => {
        const added = toggle(compositionFor('expert'), KB, true);
        expect(added.violations).toEqual([]);
        expect(added.composition.freeBlocks).toContain(KB);
        const removed = toggle(added.composition, KB, false);
        expect(removed.composition.freeBlocks).not.toContain(KB);
    });

    it('при выбранном консалтинге базу знаний не снять', () => {
        const premium = setConsalting(compositionFor('buh'), 'pkpremium');
        const result = toggle(premium, KB, false);
        expect(result.violations.map(item => item.code)).toContain('freeblock/consalting-only');
        expect(result.composition.freeBlocks).toContain(KB);
    });

    it('2 заключения и устные консультации вручную не включить никогда', () => {
        for (const code of ['twoconsalting', 'orallyconsalting']) {
            const result = toggle(compositionFor('expert'), code, true);
            expect(result.violations.map(item => item.code)).toContain('freeblock/consalting-only');
            expect(result.composition.freeBlocks).not.toContain(code);
        }
    });

    it('без правил закрытых блоков нет', () => {
        const free = compositionFor('expert', { mode: 'free' });
        expect(toggle(free, 'twoconsalting', true).composition.freeBlocks).toContain('twoconsalting');
    });
});

describe('какие блоки даёт консалтинг', () => {
    it('таблица по выбору', () => {
        expect(consaltingFreeblocks(null)).toEqual([]);
        expect(consaltingFreeblocks('unknown')).toEqual([]);
        expect(consaltingFreeblocks('sovex')).toEqual([KB, 'orallyconsalting']);
        expect(consaltingFreeblocks('pkpremium')).toEqual([KB, 'twoconsalting', 'orallyconsalting']);
    });

    it('закрыты: база знаний только пока консалтинг её даёт, остальные всегда', () => {
        const plain = compositionFor('buh');
        expect(isConsaltingLockedFreeblock(plain, KB)).toBe(false);
        expect(isConsaltingLockedFreeblock(plain, 'twoconsalting')).toBe(true);
        expect(isConsaltingLockedFreeblock(plain, 'praim')).toBe(false);
        expect(isConsaltingLockedFreeblock({ ...plain, consalting: 'sovex' }, KB)).toBe(true);
    });
});

describe('старые слепки с pbcaonsalting', () => {
    const normalized = (freeBlocks: string[]) =>
        normalizeComposition({ ...compositionFor('buh'), freeBlocks }).freeBlocks;

    it('оба кода дают один bcaonsalting', () => {
        expect(normalized(['praim', KB, 'pbcaonsalting', 'twoconsalting'])).toEqual([
            'praim',
            KB,
            'twoconsalting',
        ]);
        expect(normalized(['pbcaonsalting', 'praim', KB])).toEqual([KB, 'praim']);
    });

    it('один только pbcaonsalting читается как bcaonsalting', () => {
        expect(normalized(['praim', 'pbcaonsalting'])).toEqual(['praim', KB]);
    });
});
