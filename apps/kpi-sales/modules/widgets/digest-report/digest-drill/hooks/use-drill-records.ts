'use client';

import { useMemo } from 'react';
import {
    recordsOfMetric,
    type DigestEmployee,
    type DigestRecordMetricCode,
} from '@/modules/entities/digest';
import { catalogNames } from '../../lib/catalog-names.util';
import { useDigestData } from '../../lib/digest-data.context';
import { drillCountText, filterByQuery, pageItems } from '../lib/drill-list.util';
import { buildDrillRecordViews } from '../lib/drill-records.util';
import { useDrillPage } from './use-drill-page';

/**
 * Записи KPI за числом: из ответа дайджеста (новых запросов нет), тем же
 * правилом, что и счётчик; поиск и страницы по 50.
 */
export const useDrillRecords = (
    employee: DigestEmployee,
    code: DigestRecordMetricCode,
    query: string,
) => {
    const { report, date, domain } = useDigestData();

    const views = useMemo(
        () =>
            buildDrillRecordViews(
                recordsOfMetric(employee, code, date),
                catalogNames(report.catalog),
                { domain, listId: report.listId, date },
            ),
        [employee, code, date, report.catalog, report.listId, domain],
    );
    const found = useMemo(() => filterByQuery(views, query), [views, query]);
    const paging = useDrillPage(query, found.length);

    return {
        items: pageItems(found, paging.page),
        countText: drillCountText({
            unit: 'Записей',
            total: views.length,
            loaded: views.length,
            found: found.length,
            query,
            loading: false,
        }),
        isEmpty: found.length === 0,
        emptyText: query ? 'Ничего не найдено' : 'Записей нет',
        domain,
        ...paging,
    };
};
