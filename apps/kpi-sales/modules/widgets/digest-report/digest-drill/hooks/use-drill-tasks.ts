'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
    DIGEST_TASK_METRIC_OF_CODE,
    DigestTasksHelper,
    loadDigestTaskPages,
    type DigestEmployee,
    type DigestTaskMetricCode,
    type DigestTaskPagesState,
    type DigestTasksListFn,
} from '@/modules/entities/digest';
import { useDigestData } from '../../lib/digest-data.context';
import { drillCountText, filterByQuery, pageItems } from '../lib/drill-list.util';
import {
    DRILL_PART_ALL,
    buildDrillTaskViews,
    isDrillPartValue,
    partOfValue,
    partOptionLabel,
    taskLoadErrorText,
    taskPartOptions,
    type DrillPartValue,
} from '../lib/drill-tasks.util';
import { useDrillPage } from './use-drill-page';

const helper = new DigestTasksHelper();
const listTasks: DigestTasksListFn = dto => helper.list(dto);

interface TaskLoadState {
    status: 'loading' | 'ready' | 'error';
    pages: DigestTaskPagesState | null;
    error: string | null;
}

const LOADING: TaskLoadState = { status: 'loading', pages: null, error: null };

/**
 * Задачи за числом: строки с ручки списка задач (страницы подгружаются
 * подряд, показываются по мере прихода), переключатели разбивки колонки —
 * это part запроса; поиск — по уже загруженным строкам, страницы по 50.
 */
export const useDrillTasks = (
    employee: DigestEmployee,
    code: DigestTaskMetricCode,
    query: string,
) => {
    const { date, domain } = useDigestData();
    const metric = DIGEST_TASK_METRIC_OF_CODE[code];
    const [part, setPart] = useState<DrillPartValue>(DRILL_PART_ALL);
    const [reloadToken, setReloadToken] = useState(0);
    const [load, setLoad] = useState<TaskLoadState>(LOADING);

    useEffect(() => {
        let cancelled = false;
        setLoad(LOADING);
        loadDigestTaskPages(
            listTasks,
            { domain, date, userId: employee.userId, metric, part: partOfValue(part) },
            {
                isCancelled: () => cancelled,
                onProgress: pages => setLoad({ status: 'loading', pages, error: null }),
            },
        )
            .then(pages => {
                if (!cancelled) setLoad({ status: 'ready', pages, error: null });
            })
            .catch((error: unknown) => {
                if (!cancelled) {
                    setLoad(current => ({
                        status: 'error',
                        pages: current.pages,
                        error: taskLoadErrorText(error),
                    }));
                }
            });
        return () => {
            cancelled = true;
        };
    }, [domain, date, employee.userId, metric, part, reloadToken]);

    const retry = useCallback(() => setReloadToken(token => token + 1), []);
    const changePart = useCallback((value: string) => {
        if (isDrillPartValue(value)) setPart(value);
    }, []);
    const partChips = useMemo(
        () =>
            taskPartOptions(metric, employee.tasks).map(option => ({
                value: option.value,
                label: partOptionLabel(option),
            })),
        [metric, employee.tasks],
    );

    const views = useMemo(
        () => buildDrillTaskViews(load.pages?.rows ?? [], date),
        [load.pages, date],
    );
    const found = useMemo(() => filterByQuery(views, query), [views, query]);
    const paging = useDrillPage(`${part}|${query}`, found.length);
    const total = load.pages?.total ?? 0;
    const loading = load.status === 'loading';

    return {
        part,
        changePart,
        partChips,
        morningUnknown: metric === 'morning' && !employee.tasks?.morning,
        items: pageItems(found, paging.page),
        countText: load.pages
            ? drillCountText({
                  unit: 'Задач',
                  total,
                  loaded: views.length,
                  found: found.length,
                  query,
                  loading,
              })
            : null,
        loading,
        error: load.error,
        retry,
        capped: load.pages?.capped ?? false,
        truncated: load.pages?.last?.truncated ?? false,
        isEmpty: !loading && found.length === 0,
        emptyText: query ? 'Ничего не найдено' : 'Задач нет',
        domain,
        ...paging,
    };
};
