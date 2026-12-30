import { getComplectRuleFlags, type ComplectRuleFlags, type KComplect } from '../../../catalog';
import type { Composition, CompositionCtx, Rule } from '../../model/types';
import { compositionRegionCodes } from '../regions-edit';
import { consaltingFreeblocks, isConsaltingLockedFreeblock } from './consalting';
import { freeCompanionsFor } from './free-companions';
import { linkedZeroWeightChildren, REGION_ROOT_CODE } from './infoblock-links';

/**
 * «Очистить» наполнение: снимаются инфоблоки, ЭР, пакеты ЭР, регионы (вместе с
 * рутовым блоком reg) и бесплатные блоки со спутниками. LT, доп. пакеты LT, СТАР,
 * консалтинг, академия, комплект и режим правил остаются. По правилам остаётся
 * и то, что комплект не даёт снять поштучно: блоки noChanged со своими «Доп.
 * материалами» и бесплатными спутниками, один регион под неснимаемым reg,
 * обязательные пакеты ЭР, блоки, которые ставит консалтинг. В режиме «Без
 * правил» поштучно снимается всё, поэтому и «Очистить» оставляет только блоки
 * выбранного консалтинга: сам консалтинг ведь остаётся.
 *
 * noChanged и обязательные пакеты ЭР сейчас есть только у комплектов ПРОФ
 * (complect-rule-flags). Код и тип комплекта правят в админке: «Универсальный»
 * тип у такого комплекта включает эти ветки без правки кода.
 */

/** Списки состава, которые чистит действие */
const CLEARED_LISTS = [
    'infoblocks',
    'ers',
    'erPackets',
    'ersInPacket',
    'freeBlocks',
    'regions',
    'regionsUnweighted',
] as const satisfies readonly (keyof Composition)[];

/**
 * Чистится наполнение только универсальной линейки: менеджер собирает его сам.
 * У ПРОФ наполнение задано комплектом и проверяется по эталону веса, пустой
 * ПРОФ — испорченный комплект, поэтому действие его состав не меняет.
 */
export const isFillingClearable = (complect: Pick<KComplect, 'type'>): boolean => complect.type === 'universal';

/** Регион, который остаётся под неснимаемым reg: регион клиента, иначе первый в составе */
const lockedRegionOf = (composition: Composition, regionCode: string | null | undefined): string | undefined => {
    const codes = compositionRegionCodes(composition);
    return codes.find(code => code === regionCode) ?? codes[0];
};

/** Состав без наполнения; тот же объект, если снимать нечего */
export const clearFilling = (composition: Composition, ctx: CompositionCtx): Composition => {
    if (!isFillingClearable(ctx.complect)) return composition;
    const byRules = composition.mode === 'rules';
    const flags: ComplectRuleFlags = byRules ? getComplectRuleFlags(ctx.complect) : {};

    const lockedBlocks = composition.infoblocks.filter(code => flags.noChanged?.includes(code));
    const keptBlocks = [...lockedBlocks, ...linkedZeroWeightChildren(lockedBlocks, ctx.catalog)];
    const keptCompanions = freeCompanionsFor(lockedBlocks);
    const keptRegion = lockedBlocks.includes(REGION_ROOT_CODE)
        ? lockedRegionOf(composition, ctx.regionCode)
        : undefined;
    const keepsFreeBlock = (code: string): boolean =>
        keptCompanions.includes(code) ||
        (byRules
            ? isConsaltingLockedFreeblock(composition, code)
            : consaltingFreeblocks(composition.consalting).includes(code));

    const next: Composition = {
        ...composition,
        infoblocks: composition.infoblocks.filter(code => keptBlocks.includes(code)),
        ers: [],
        erPackets: flags.erPacketsRequired ? composition.erPackets : [],
        ersInPacket: flags.erPacketsRequired ? composition.ersInPacket : [],
        freeBlocks: composition.freeBlocks.filter(keepsFreeBlock),
        regions: composition.regions.filter(code => code === keptRegion),
        regionsUnweighted: composition.regionsUnweighted.filter(code => code === keptRegion),
    };
    // действие только снимает: длины списков прежние, значит состав тот же
    return CLEARED_LISTS.some(list => next[list].length !== composition[list].length) ? next : composition;
};

const lockedNotice = (composition: Composition, ctx: CompositionCtx): string[] => {
    const names = composition.infoblocks.map(code => ctx.catalog.infoblocks[code]?.name ?? code);
    return names.length ? [`Остались блоки, которые комплект снять не даёт: «${names.join('», «')}»`] : [];
};

export const clearFillingRule: Rule = {
    code: 'clear-filling',
    actions: ['clearFilling'],
    apply: (composition, action, ctx) => {
        if (action.kind !== 'clearFilling') return null;
        const next = clearFilling(composition, ctx);
        return {
            composition: next,
            violations: [],
            autoFixes: next === composition ? [] : lockedNotice(next, ctx),
        };
    },
};
