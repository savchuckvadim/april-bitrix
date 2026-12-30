import {
    violation,
    type Composition,
    type CompositionCtx,
    type Rule,
    type RuleResult,
} from '../../model/types';
import { addUnique, remove } from '../utils';
import { isConsaltingLockedFreeblock } from './consalting';
import { freeCompanionOf } from './free-companions';

/**
 * Бесплатные блоки (legacy fillingFreeblocksWithUncheck / CHANGE_FREE):
 * - консалтинговые блоки (2 заключения / устные консультации, а пока выбран
 *   консалтинг и база знаний) меняются только выбором консалтинга;
 * - онлайн-архивы судебной практики в PROF привязаны к инфоблокам: пока
 *   арбитражная практика в составе — online2 не снять, пока «суды общей
 *   юрисдикции» — online1 не снять (в универсале тумблер свободный);
 * - остальные блоки, в том числе «Гарант ЧекФарм», переключаются свободно.
 */

/** Платные блоки, пока которые в составе, бесплатный блок у ПРОФ не снять */
const dependencyBlocks = (free: string): readonly string[] => {
    const companion = freeCompanionOf(free);
    return companion?.lockedInProf ? companion.parents : [];
};

export const applyFreeBlockToggle = (
    composition: Composition,
    code: string,
    checked: boolean,
    ctx: CompositionCtx,
): RuleResult => {
    if (isConsaltingLockedFreeblock(composition, code)) {
        return {
            composition,
            violations: [
                violation(
                    'freeblock/consalting-only',
                    'Блок входит в консалтинг и меняется выбором консалтинга',
                ),
            ],
            autoFixes: [],
        };
    }

    if (!checked && ctx.complect.type === 'prof') {
        const dependency = dependencyBlocks(code).find(block =>
            composition.infoblocks.includes(block),
        );
        if (dependency) {
            const name = ctx.catalog.infoblocks[dependency]?.name ?? dependency;
            return {
                composition,
                violations: [
                    violation(
                        'freeblock/dependency-locked',
                        `Архив идёт вместе с блоком «${name}» — снимите сначала его`,
                    ),
                ],
                autoFixes: [],
            };
        }
    }

    return {
        composition: {
            ...composition,
            freeBlocks: checked
                ? addUnique(composition.freeBlocks, code)
                : remove(composition.freeBlocks, code),
        },
        violations: [],
        autoFixes: [],
    };
};

export const freeBlocksRule: Rule = {
    code: 'free-blocks',
    actions: ['toggleFreeBlock'],
    apply: (composition, action, ctx) =>
        action.kind === 'toggleFreeBlock'
            ? applyFreeBlockToggle(composition, action.code, action.checked, ctx)
            : null,
};
