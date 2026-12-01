'use client';

import { useEffect, useState } from 'react';
import { readSummaryExpanded, storeSummaryExpanded } from '../lib/summary-collapse-storage.util';

/**
 * Свёртка сводки на страницах документов: по умолчанию свёрнута, выбор
 * менеджера помнится в браузере. Хранилище читается после монтирования: на
 * сервере его нет, и первая отрисовка совпадает с серверной.
 */
export const useSummaryCollapse = (collapsible: boolean) => {
    const [expanded, setExpanded] = useState(false);

    useEffect(() => {
        if (collapsible) setExpanded(readSummaryExpanded());
    }, [collapsible]);

    const toggle = () => {
        const next = !expanded;
        setExpanded(next);
        storeSummaryExpanded(next);
    };

    return { collapsed: collapsible && !expanded, toggle };
};
