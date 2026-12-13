'use client';

import { useMemo, useState } from 'react';
import { usePortal } from '@/modules/entities/portal/hooks';
import { sortCatalogSummary, summaryTotal } from '../onec-catalog-summary.util';
import { useOnecCatalogSummary } from './use-onec-catalog';

/**
 * Каркас страницы: портал, сводка в порядке выгрузки и выбранный
 * справочник. Пока ничего не выбрано (или выбранного больше нет после
 * загрузки), таблица показывает первый справочник сводки.
 */
export const useOnecCatalogPanel = (portalId: number) => {
    const portal = usePortal(portalId);
    const summary = useOnecCatalogSummary(portalId);
    const rows = useMemo(() => sortCatalogSummary(summary.data ?? []), [summary.data]);
    const [selected, setSelected] = useState<string | null>(null);

    const catalog =
        selected && rows.some(row => row.catalog === selected)
            ? selected
            : (rows[0]?.catalog ?? null);

    return {
        domain: portal.data?.domain,
        rows,
        total: summaryTotal(rows),
        isLoading: summary.isLoading,
        error: summary.error,
        catalog,
        selectCatalog: setSelected,
    };
};
