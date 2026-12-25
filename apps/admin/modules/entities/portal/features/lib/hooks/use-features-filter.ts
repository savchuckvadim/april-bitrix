'use client';

import { useState } from 'react';
import type { FeaturesFilter, PortalFeatures } from '../../model';
import { featureParts } from '../view/feature-parts.view';
import { statusCounts, statusFilterOf } from '../view/features-filter.view';

/** Поиск и отбор по статусу: части с подошедшими возможностями и числа чипов. */
export const useFeaturesFilter = (data: PortalFeatures) => {
    const [filter, setFilter] = useState<FeaturesFilter>({
        query: '',
        status: 'all',
    });

    return {
        query: filter.query,
        status: filter.status,
        counts: statusCounts(data.features, filter.query),
        parts: featureParts(data, filter),
        setQuery: (query: string) => setFilter(prev => ({ ...prev, query })),
        setStatus: (id: string) =>
            setFilter(prev => ({
                ...prev,
                status: statusFilterOf(id, prev.status),
            })),
    };
};

export type FeaturesFilterState = ReturnType<typeof useFeaturesFilter>;
