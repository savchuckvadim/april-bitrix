import { resolveSupply, type Catalog } from '@/modules/entities/catalog';
import type { DealInvoice } from '@/modules/entities/deal-invoice';
import {
    buildOfRecord,
    type BuildLike,
    type ComplectVariantRecordDto,
} from '@/modules/entities/complect-variant';
import { contractTypeOf, toDocSupply } from '@/modules/entities/document-payload/lib/build-doc-refs';
import { toDocRowSet } from '@/modules/entities/document-payload/lib/build-doc-rows';
import {
    GENERAL_SET_NUMBER,
    alternativeSetNumber,
} from '@/modules/entities/document-payload/lib/doc-set-numbers';
import { findMainRow, type RowSet } from '@/modules/entities/row-set';
import { docSetToCompareSet } from './doc-set-to-compare-set.util';
import type { CompareSet } from './is-invoice-current.util';

/** Что счёту нужно знать о нём, чтобы найти нынешний набор. */
export type InvoiceSetRef = Pick<DealInvoice, 'variantSmartId' | 'setKind' | 'setIndex'>;

export interface CurrentSetSources {
    /** Каталог загружен: без него строки набора в вид счёта не привести. */
    catalog: Catalog | null;
    /** Живая сборка конструктора (то, что сейчас в `rowSet`). */
    live: BuildLike;
    /** Вариант, которым живая сборка сейчас является; null — открытого варианта нет. */
    openVariantSmartId: number | null;
    /** Слепки вариантов сделки. */
    records: readonly ComplectVariantRecordDto[];
    /** На портале есть смарт «Варианты комплекта». */
    hasVariantSmart: boolean;
}

/** Нынешний набор счёта; `null` — сравнить не с чем. */
export type CurrentSetResolver = (invoice: InvoiceSetRef) => CompareSet | null;

const pickSet = (build: BuildLike, ref: InvoiceSetRef): { set: RowSet; number: number } | null => {
    if (ref.setKind === 'general') {
        // сборка держит один общий набор
        if (ref.setIndex !== null && ref.setIndex !== 0) return null;
        return { set: build.general, number: GENERAL_SET_NUMBER };
    }
    if (ref.setIndex === null) return null;
    const set = build.alternative[ref.setIndex];
    return set ? { set, number: alternativeSetNumber(ref.setIndex) } : null;
};

/**
 * Поставка и вид договора варианта: бэк печатает их в счёте по главной строке
 * общего набора (так их берёт и запрос документов), для набора для сравнения
 * они те же. Определить нельзя (нет главной строки, нет записи в каталоге) —
 * null, поле в сравнении не участвует.
 */
const variantMeta = (
    catalog: Catalog,
    general: RowSet,
): Pick<CompareSet, 'supplyTitle' | 'contractType'> => {
    const main = findMainRow(general);
    if (!main) return { supplyTitle: null, contractType: null };
    const supply = resolveSupply(catalog, main.refs.supplyCode);
    const contract = catalog.contracts.byCode[main.refs.contractCode];
    return {
        supplyTitle: supply ? toDocSupply(catalog, supply).name : null,
        contractType: contract ? contractTypeOf(contract) : null,
    };
};

const toCompareSet = (
    catalog: Catalog,
    build: BuildLike,
    picked: { set: RowSet; number: number },
): CompareSet | null => {
    if (picked.set.rows.length === 0) return null;
    try {
        return {
            ...docSetToCompareSet(toDocRowSet(catalog, picked.set, picked.number)),
            ...variantMeta(catalog, build.general),
        };
    } catch {
        // в каталоге нет договора или поставки строки: честнее без метки, чем с ложной
        return null;
    }
};

const safeBuildOfRecord = (record: ComplectVariantRecordDto): BuildLike | null => {
    try {
        return buildOfRecord(record);
    } catch {
        return null;
    }
};

/**
 * Поиск нынешнего набора счёта. Разбор слепка варианта дорогой, поэтому
 * считается по требованию и запоминается: сборка варианта один раз на вариант,
 * набор один раз на (вариант, вид набора, индекс). Резолвер создаётся заново
 * при смене источников, вместе с ним уходит и память.
 *
 * - счёт открытого варианта сверяется с живой сборкой;
 * - счёт другого варианта со сборкой из записи варианта (`buildOfRecord`);
 * - счёт без варианта сверяется с живой сборкой, только если на портале нет
 *   смарта вариантов; иначе он может относиться к нескольким вариантам сразу.
 */
export const createCurrentSetResolver = (sources: CurrentSetSources): CurrentSetResolver => {
    const builds = new Map<number | null, BuildLike | null>();
    const sets = new Map<string, CompareSet | null>();

    const buildOf = (variantSmartId: number | null): BuildLike | null => {
        if (variantSmartId === null) return sources.hasVariantSmart ? null : sources.live;
        if (variantSmartId === sources.openVariantSmartId) return sources.live;
        const record = sources.records.find(item => item.variantSmartId === variantSmartId);
        return record ? safeBuildOfRecord(record) : null;
    };

    const cachedBuild = (variantSmartId: number | null): BuildLike | null => {
        if (!builds.has(variantSmartId)) builds.set(variantSmartId, buildOf(variantSmartId));
        return builds.get(variantSmartId) ?? null;
    };

    return invoice => {
        const { catalog } = sources;
        if (!catalog) return null;
        const key = `${invoice.variantSmartId ?? 'none'}|${invoice.setKind}|${invoice.setIndex ?? 'none'}`;
        const cached = sets.get(key);
        if (cached !== undefined) return cached;
        const build = cachedBuild(invoice.variantSmartId);
        const picked = build ? pickSet(build, invoice) : null;
        const resolved = build && picked ? toCompareSet(catalog, build, picked) : null;
        sets.set(key, resolved);
        return resolved;
    };
};
