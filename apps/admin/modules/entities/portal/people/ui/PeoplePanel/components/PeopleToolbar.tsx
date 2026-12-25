'use client';

import { AButton } from '@workspace/april-ui';
import { FilterChips } from '@workspace/april-ui/fields';
import { Input } from '@workspace/ui/components/input';
import {
    ENROLL_BATCH_LIMIT,
    ENROLL_TEXT,
} from '../../../consts/enroll.const';
import {
    PEOPLE_FILTER_TITLE,
    PEOPLE_STATUS_FILTERS,
    PEOPLE_TEXT as TEXT,
} from '../../../consts/people.const';
import type { PeopleFilterState } from '../../../lib/hooks/use-people-filter';

interface PeopleToolbarProps {
    filter: PeopleFilterState;
    isRefreshing: boolean;
    onRefresh: () => void;
    onEnrollSelected: () => void;
}

/** Поиск, отбор по статусу, «Завести выбранных» и обновление из Битрикс24. */
export const PeopleToolbar = ({
    filter,
    isRefreshing,
    onRefresh,
    onEnrollSelected,
}: PeopleToolbarProps) => {
    const selectedCount = filter.selected.length;

    return (
        <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-2">
                <Input
                    type="search"
                    className="w-72 max-w-full"
                    value={filter.query}
                    placeholder={TEXT.search}
                    aria-label={TEXT.search}
                    onChange={event => filter.setQuery(event.target.value)}
                />
                <div>
                    <AButton
                        title={isRefreshing ? TEXT.refreshing : TEXT.refresh}
                        size="medium"
                        color="grey"
                        isActive={!isRefreshing}
                        clickHendler={onRefresh}
                    />
                </div>
                {selectedCount > 0 && (
                    <div>
                        <AButton
                            title={ENROLL_TEXT.batchButton(selectedCount)}
                            size="medium"
                            clickHendler={onEnrollSelected}
                        />
                    </div>
                )}
                {selectedCount >= ENROLL_BATCH_LIMIT && (
                    <p className="text-xs text-muted-foreground">
                        {ENROLL_TEXT.limit}
                    </p>
                )}
            </div>
            <FilterChips
                ariaLabel={TEXT.filterLabel}
                items={PEOPLE_STATUS_FILTERS.map(status => ({
                    id: status,
                    label: PEOPLE_FILTER_TITLE[status],
                    count: filter.counts.get(status),
                    selected: filter.status === status,
                }))}
                onToggle={filter.setStatus}
            />
        </div>
    );
};
