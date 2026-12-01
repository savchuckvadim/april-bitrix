import { academyPackageLabel, resolveSupply, type Catalog } from '@/modules/entities/catalog';
import {
    checkComplectWeight,
    describeLtPackets,
    isLtFreeNonstandard,
    ltNonstandardFreeText,
    type LtPacketView,
} from '@/modules/entities/composition';
import {
    TAX_COEFFICIENT,
    buildTotalRow,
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
            value: `${weight.weight} из ${weight.expected}`,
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
        facts.push({
            label: 'Консалтинг',
            value:
                catalog.services.consalting.find(
                    service => service.code === composition.consalting,
                )?.name ?? 'Горячая линия',
        });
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

/** Итог основного набора: сумма и НДС (легаси format-set-block-summary). */
export const buildSummaryTotal = (
    general: RowSet,
    withTax: boolean,
): SummaryTotal | null => {
    const total = buildTotalRow(general);
    if (!total) return null;
    const sum = total.price.sum;
    return {
        sum: formatRub(sum),
        note: withTax
            ? `в том числе НДС 5% — ${formatRub(sum - sum / TAX_COEFFICIENT)}`
            : null,
        itemsCount: general.rows.length,
    };
};
