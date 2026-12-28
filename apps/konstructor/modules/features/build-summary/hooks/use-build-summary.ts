'use client';

import { useMemo } from 'react';
import { useAppSelector } from '@/modules/app';
import { selectCatalog } from '@/modules/entities/catalog';
import {
    selectAlternativeSets,
    selectGeneralSet,
    selectMainRow,
    selectRowSetContext,
} from '@/modules/entities/row-set';
import { selectBuildErrors } from '@/modules/features/build-errors';
import {
    buildSummaryFacts,
    buildSummaryTotal,
} from '../lib/build-summary.util';
import { collapsedFacts, summaryHeadline } from '../lib/summary-headline.util';
import { useSummaryCollapse } from './use-summary-collapse';
import { useSummaryWarningToast } from './use-summary-warning-toast';

/**
 * Сводка текущей сборки для саммари шагов и хаба документов. Итог считается
 * здесь в useMemo: селектор итога собирал бы новую строку на каждый вызов.
 * `collapsible` — страницы документов: факты свёрнуты, кроме предупреждений.
 * О проблеме с полным текстом сводка ещё и говорит тостом.
 */
export const useBuildSummary = (collapsible = false) => {
    const catalog = useAppSelector(selectCatalog);
    const context = useAppSelector(selectRowSetContext);
    const general = useAppSelector(selectGeneralSet);
    const mainRow = useAppSelector(selectMainRow);
    const comparisonCount = useAppSelector(selectAlternativeSets).length;
    const errors = useAppSelector(selectBuildErrors);

    // пакет академии выбран, но под срок сделки не подходит — строки в наборе нет
    const hasAcademyRow = general.rows.some(row => row.productType === 'academy');
    const facts = useMemo(
        () =>
            mainRow
                ? buildSummaryFacts(catalog, context, mainRow, comparisonCount, hasAcademyRow, errors)
                : [],
        [catalog, context, mainRow, comparisonCount, hasAcademyRow, errors],
    );
    const total = useMemo(
        () => buildSummaryTotal(general, context.withTax, catalog),
        [general, context.withTax, catalog],
    );

    const collapse = useSummaryCollapse(collapsible);
    useSummaryWarningToast(facts);

    return {
        hasMainRow: Boolean(mainRow),
        visibleFacts: collapse.collapsed ? collapsedFacts(facts) : facts,
        headline: summaryHeadline(facts),
        collapsed: collapse.collapsed,
        toggle: collapse.toggle,
        total,
    };
};
