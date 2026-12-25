'use client';

import { FilterChips } from '@workspace/april-ui/fields';
import { Input } from '@workspace/ui/components/input';
import {
    FEATURE_FILTER_TITLE,
    FEATURE_STATUS_FILTERS,
    FEATURES_TEXT as TEXT,
} from '../../../consts/features.const';
import type { FeaturesFilterState } from '../../../lib/hooks/use-features-filter';

/** Поиск по названию и отбор по статусу. */
export const FeaturesToolbar = ({
    filter,
}: {
    filter: FeaturesFilterState;
}) => (
    <div className="flex flex-wrap items-center gap-3">
        <Input
            type="search"
            className="w-72 max-w-full"
            value={filter.query}
            placeholder={TEXT.search}
            aria-label={TEXT.search}
            onChange={event => filter.setQuery(event.target.value)}
        />
        <FilterChips
            ariaLabel={TEXT.filterLabel}
            items={FEATURE_STATUS_FILTERS.map(status => ({
                id: status,
                label: FEATURE_FILTER_TITLE[status],
                count: filter.counts.get(status),
                selected: filter.status === status,
            }))}
            onToggle={filter.setStatus}
        />
    </div>
);
