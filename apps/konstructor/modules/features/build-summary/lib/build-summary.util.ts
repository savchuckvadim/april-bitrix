import { academyPackageLabel, resolveSupply, type Catalog } from '@/modules/entities/catalog';
import {
    checkComplectWeight,
    currentConsalting,
    describeLtPackets,
    isLtFreeNonstandard,
    ltNonstandardFreeText,
    type Composition,
    type LtPacketView,
} from '@/modules/entities/composition';
import {
    TAX_COEFFICIENT,
    buildTotalRow,
    isTaxedRow,
    taxedRowsSum,
    type KRow,
    type RowSet,
    type RowSetContext,
} from '@/modules/entities/row-set';
import { formatRub } from '@/modules/shared/lib/money';

export interface SummaryFact {
    label: string;
    value: string;
    /** Значение требует внимания: например, пакет LT не собран */
    isWarning?: boolean;
    /** Что не так, полным текстом: подсказка у значения, открывается сама */
    hint?: string | null;
}

/** Legal Tech строкой: бесплатная часть, платный и доп. пакеты. */
const ltSummaryValue = (packets: LtPacketView[]): string => {
    const parts: string[] = [];
    const extras = packets.filter(packet => packet.kind === 'extra').length;
    for (const packet of packets) {
        if (packet.kind === 'included' && packet.services.length) {
            parts.push(
                isLtFreeNonstandard(packet)
                    ? `в комплекте: ${packet.services.length} (нестандартно)`
                    : `в комплекте: ${packet.services.length}`,
            );
        }
        if (packet.kind === 'paid') {
            parts.push(`платно: вес ${packet.weight}`);
        }
    }
    if (extras) parts.push(`доп. пакетов: ${extras}`);
    return parts.join(', ') || 'нет';
};

/** Консалтинг строкой: одна услуга, у входящей в комплект без доплаты — пометка. */
const consaltingSummaryValue = (catalog: Catalog, composition: Composition): string => {
    const service = currentConsalting(catalog, [composition.complectCode], composition.consalting);
    if (!service) return 'Горячая линия';
    return service.code === composition.consalting ? service.name : `${service.name} (в комплекте)`;
};

export interface SummaryTotal {
    sum: string;
    /** «в том числе НДС 5% — Y ₽» при налоге поставщика. */
    note: string | null;
    itemsCount: number;
}

/**
 * Сводка главной строки (легаси ResultContainer): комплект, вес, доступы,
 * договор, регион, сервисы наполнения, наборы для сравнения.
 */
export const buildSummaryFacts = (
    catalog: Catalog,
    context: RowSetContext,
    mainRow: KRow,
    comparisonCount: number,
    hasAcademyRow = true,
): SummaryFact[] => {
    const { complectCode, supplyCode, contractCode } = mainRow.refs;
    const complect = catalog.complects.byCode[complectCode ?? ''] ?? null;
    const composition = mainRow.composition;
    const facts: SummaryFact[] = [
        { label: 'Комплект', value: complect?.title ?? mainRow.names.shortName },
    ];

    if (complect && composition) {
        const weight = checkComplectWeight(composition, {
            complect,
            catalog,
            regionCode: context.regionCode,
        });
        facts.push({
            label: 'Вес',
            // у универсальной линейки эталона веса нет (у «Максимума» он 0): виден только набранный
            value: complect.type === 'universal' ? String(weight.weight) : `${weight.weight} из ${weight.expected}`,
        });
    }
    facts.push(
        {
            label: 'Доступ',
            value: resolveSupply(catalog, supplyCode)?.name ?? '—',
        },
        {
            label: 'Договор',
            value: catalog.contracts.byCode[contractCode]?.name ?? '—',
        },
        {
            label: 'Регион',
            value: catalog.regions.byCode[context.regionCode ?? '']?.title ?? '—',
        },
    );

    if (composition) {
        const ltPackets = describeLtPackets(composition, {
            catalog,
            complect,
            serviceDepartment: context.serviceDepartment,
        });
        const nonstandard = ltPackets.find(isLtFreeNonstandard);
        facts.push({
            label: 'Legal Tech',
            value: ltSummaryValue(ltPackets),
            isWarning:
                Boolean(nonstandard) ||
                ltPackets.some(packet => packet.status === 'incomplete' || packet.status === 'locked'),
            hint: nonstandard ? ltNonstandardFreeText(nonstandard, { catalog, complect }) : null,
        });
        facts.push({ label: 'Консалтинг', value: consaltingSummaryValue(catalog, composition) });
        if (composition.star) facts.push({ label: 'СТАР', value: 'включён' });
        const academy = catalog.academy.find(pkg => pkg.code === composition.academy);
        if (academy) {
            facts.push({
                label: 'Академия',
                value: hasAcademyRow ? academyPackageLabel(academy) : `${academyPackageLabel(academy)} — не под срок`,
                isWarning: !hasAcademyRow,
            });
        }
    }
    if (comparisonCount > 0) {
        facts.push({
            label: 'Для сравнения',
            value: `наборов: ${comparisonCount}`,
        });
    }
    return facts;
};

/**
 * НДС 5% сидит только в строках с налогом (без лицензионных договоров и
 * бесплатных). Все строки с налогом: от итога как есть, так ручная правка
 * итога учитывается; иначе от суммы налоговых строк.
 */
const vatOf = (set: RowSet, sum: number, catalog: Catalog): number | null => {
    const allTaxed = set.rows.every(row => row.isFree || isTaxedRow(row, catalog));
    const base = allTaxed ? sum : taxedRowsSum(set, catalog);
    // облагаемой базы нет (одни лицензии): строки про НДС не показываем
    return base > 0 ? base - base / TAX_COEFFICIENT : null;
};

/** Итог основного набора: сумма и НДС (легаси format-set-block-summary). */
export const buildSummaryTotal = (
    general: RowSet,
    withTax: boolean,
    catalog: Catalog,
): SummaryTotal | null => {
    const total = buildTotalRow(general);
    if (!total) return null;
    const sum = total.price.sum;
    const vat = withTax ? vatOf(general, sum, catalog) : null;
    return {
        sum: formatRub(sum),
        note: vat !== null ? `в том числе НДС 5% — ${formatRub(vat)}` : null,
        itemsCount: general.rows.length,
    };
};
