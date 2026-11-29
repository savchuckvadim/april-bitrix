import type { Composition, CompositionCtx, Rule, RuleResult } from '../../model/types';
import { addUnique, remove } from '../utils';

/**
 * Консалтинг (legacy fillingConsalting):
 * - «Горячая линия» (hotline) включена всегда и не переключается —
 *   в модели её нет, есть только платный выбор;
 * - выбор эксклюзивен: sovex («Советы экспертов») ИЛИ pkpremium («ПК Премиум»);
 * - sovex → freeBlocks + [bcaonsalting, orallyconsalting] − [twoconsalting];
 * - pkpremium → freeBlocks + [bcaonsalting, twoconsalting, orallyconsalting];
 * - null → снимаются «2 заключения», «устные консультации» и база знаний;
 *   блоки из бесплатных блоков по умолчанию комплекта остаются.
 *
 * База знаний у обеих услуг прайса та же, что в бесплатных блоках комплекта
 * («База знаний службы правового консалтинга»), поэтому отдельного блока
 * «ПК Премиум: База знаний» нет: он печатал бы базу знаний дважды.
 */

/** База знаний службы правового консалтинга: обычный бесплатный блок */
export const KNOWLEDGE_BASE_FREEBLOCK = 'bcaonsalting';

/** Блоки, которые появляются в составе только вместе с консалтингом */
export const CONSALTING_ONLY_FREEBLOCKS = ['twoconsalting', 'orallyconsalting'] as const;

/** Все бесплатные блоки, которые ставит консалтинг */
export const CONSALTING_FREEBLOCKS = [
    KNOWLEDGE_BASE_FREEBLOCK,
    ...CONSALTING_ONLY_FREEBLOCKS,
] as const;

const FREEBLOCKS_BY_CONSALTING: Readonly<Record<string, readonly string[]>> = {
    sovex: [KNOWLEDGE_BASE_FREEBLOCK, 'orallyconsalting'],
    pkpremium: CONSALTING_FREEBLOCKS,
};

/** Бесплатные блоки выбранного консалтинга; без консалтинга пусто */
export const consaltingFreeblocks = (code: string | null): readonly string[] =>
    (code ? FREEBLOCKS_BY_CONSALTING[code] : undefined) ?? [];

export const applyConsalting = (
    composition: Composition,
    code: string | null,
    ctx: CompositionCtx,
): RuleResult => {
    const autoFixes: string[] = [];
    let freeBlocks = composition.freeBlocks;
    // блоки, которые комплект держит по умолчанию (база знаний у «Бухгалтера»,
    // устные консультации у «Компании PRO»), смена консалтинга не снимает
    const keptByComplect = (block: string) => ctx.complect.defaults.freeBlocks.includes(block);
    for (const block of CONSALTING_ONLY_FREEBLOCKS) {
        if (!keptByComplect(block)) freeBlocks = remove(freeBlocks, block);
    }
    // базу знаний снимаем, только если её давал прежний консалтинг
    if (composition.consalting !== null && !keptByComplect(KNOWLEDGE_BASE_FREEBLOCK)) {
        freeBlocks = remove(freeBlocks, KNOWLEDGE_BASE_FREEBLOCK);
    }

    for (const block of consaltingFreeblocks(code)) {
        freeBlocks = addUnique(freeBlocks, block);
    }
    if (code === 'sovex') {
        autoFixes.push('Добавлены бесплатные блоки Советов экспертов');
    } else if (code === 'pkpremium') {
        autoFixes.push('Добавлены бесплатные блоки Правового консалтинга');
    }

    return {
        composition: { ...composition, consalting: code, freeBlocks },
        violations: [],
        autoFixes,
    };
};

/**
 * Блок меняется только выбором консалтинга: «2 заключения» и «устные
 * консультации» всегда, база знаний — пока выбранный консалтинг её даёт.
 * Прямое переключение галочкой запрещено.
 */
export const isConsaltingLockedFreeblock = (composition: Composition, code: string): boolean =>
    (CONSALTING_ONLY_FREEBLOCKS as readonly string[]).includes(code) ||
    consaltingFreeblocks(composition.consalting).includes(code);

export const consaltingRule: Rule = {
    code: 'consalting',
    actions: ['setConsalting'],
    apply: (composition, action, ctx) =>
        action.kind === 'setConsalting' ? applyConsalting(composition, action.code, ctx) : null,
};
