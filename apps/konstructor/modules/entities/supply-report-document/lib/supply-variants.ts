import type { RootState } from '@/modules/app/model/store';
import { resolveVariantTitle, selectModeVariantParticipants } from '../../complect-variant';
// чистые модули contract-document прямыми путями: баррель тянет thunk договора
import { buildContractVariantCore } from '../../contract-document/lib/build-contract-core';
import { coreInputOf } from '../../contract-document/lib/build-contract-request';
import { buildContractLt } from '../../contract-document/lib/contract-lt.util';
import type { ContractUnit } from '../../contract-document/lib/contract-units';
import { selectContractUnits } from '../../contract-document/lib/select-contract-units';
import type { ContractSpecificationItem } from '../../contract-document/model/dto';
import { docComposition, hasComplectSections, rowDocComposition, type DocGarantSection } from '../../document-payload';
import { findMainRow, type RowSet } from '../../row-set';
import type { SupplyComplect, SupplyVariant } from '../model/dto';
import { withInternalFreeLt } from './supply-free-lt.util';
import { openSpecificationOf, unitSpecificationOf } from './supply-specification';

/** Проданный набор до сборки в запрос. */
interface SupplySource {
    /** Вариант, которому принадлежит набор; сборка без варианта — null */
    variantSmartId: number | null;
    title: string;
    general: RowSet;
    /** Спецификация с правками менеджера; пусто — бэк соберёт её из набора */
    specification: ContractSpecificationItem[];
}

const unitSource = (state: RootState, unit: ContractUnit): SupplySource => ({
    variantSmartId: unit.variantSmartId,
    title: unit.title,
    general: unit.general,
    specification: unitSpecificationOf(state, unit),
});

/** Сборка на экране. Закрытый вариант в продаже не участвует, и его имени у неё нет. */
const liveSource = (state: RootState): SupplySource => {
    const { openVariantSmartId, items } = state.complectVariant;
    const isSold = selectModeVariantParticipants(state).some(
        ({ variantSmartId }) => variantSmartId === openVariantSmartId,
    );
    const variantSmartId = isSold ? openVariantSmartId : null;
    return {
        variantSmartId,
        title: variantSmartId === null ? '' : resolveVariantTitle(items, variantSmartId),
        general: state.rowSet.general,
        specification: openSpecificationOf(state),
    };
};

/** Набор целиком описан полями запроса: комплект один, и спецификация прочитана. */
const isDescribedByRequest = ({ general, specification }: SupplySource): boolean =>
    !hasComplectSections(general) && specification.length > 0;

/**
 * Набор в запрос: товары построчно, у каждого комплекта его строка цены,
 * наполнение и Legal Tech. Документы внутренние, поэтому бесплатный Legal Tech
 * без пакета своего веса идёт с пометкой «собран нестандартно».
 */
const buildSupplyVariant = (
    state: RootState,
    { general, specification, ...source }: SupplySource,
): SupplyVariant | null => {
    const input = coreInputOf(state, general);
    const main = findMainRow(general);
    const composition = main && docComposition(main, general);
    if (!composition) return null;
    const ltOf = (content: typeof composition) =>
        buildContractLt(input.catalog, content, input.serviceDepartment, 'internal');
    const lt = ltOf(composition);
    const variant = buildContractVariantCore({
        ...input,
        ...source,
        specification: withInternalFreeLt(specification, lt.freePacket),
    });
    if (!variant) return null;

    const withOwnLt = (section: DocGarantSection): SupplyComplect => {
        const row = section.rowIndex === undefined ? undefined : general.rows[section.rowIndex];
        const content = row && rowDocComposition(row, general);
        return content ? { ...section, lt: ltOf(content) } : section;
    };
    const { complects, ...rest } = variant;
    return { ...rest, lt, ...(complects ? { complects: complects.map(withOwnLt) } : {}) };
};

/**
 * Проданные наборы по тому же правилу, что в договоре и товарах сделки:
 * варианты проданы вместе — каждый своим набором, иначе одна сборка на экране.
 * Сборке набор нужен не всегда, это решает `isLiveNeeded`.
 */
const soldSets = (state: RootState, isLiveNeeded: (live: SupplySource) => boolean): SupplyVariant[] => {
    const { units } = selectContractUnits(state);
    const sources = units.length
        ? units.map(unit => unitSource(state, unit))
        : [liveSource(state)].filter(isLiveNeeded);
    return sources.flatMap(source => buildSupplyVariant(state, source) ?? []);
};

/**
 * Наборы заявки поставки. Сборка на экране идёт набором, когда у неё есть
 * вариант (заявка ставит на него ссылку и меняет стадию) или полей запроса мало.
 */
export const supplyVariantsOf = (state: RootState): SupplyVariant[] =>
    soldSets(state, live => live.variantSmartId !== null || !isDescribedByRequest(live));

/** Наборы отчёта; undefined — отчёт целиком описан полями запроса. */
export const reportVariantsOf = (state: RootState): SupplyVariant[] | undefined => {
    const variants = soldSets(state, live => !isDescribedByRequest(live));
    return variants.length ? variants : undefined;
};
