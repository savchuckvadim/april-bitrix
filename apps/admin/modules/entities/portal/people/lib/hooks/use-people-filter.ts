'use client';

import { useState } from 'react';
import type { PeopleFilter, Person } from '../../model';
import {
    filterPeople,
    statusCounts,
    statusFilterOf,
} from '../view/people-filter.view';
import {
    isAllSelected,
    selectedPeople,
    toggleAll,
    toggleKey,
} from '../view/people-selection.view';

/** Поиск, отбор по статусу и отметки «Завести выбранных». */
export const usePeopleFilter = (people: readonly Person[]) => {
    const [filter, setFilter] = useState<PeopleFilter>({
        query: '',
        status: 'all',
    });
    const [marked, setMarked] = useState<readonly string[]>([]);

    const visible = filterPeople(people, filter);
    // Заведённые после отметки в пачку больше не входят и место не занимают.
    const selected = selectedPeople(people, marked);
    const selectedKeys = selected.map(person => person.key);

    return {
        query: filter.query,
        status: filter.status,
        counts: statusCounts(people, filter.query),
        visible,
        selected,
        selectedKeys,
        isAllSelected: isAllSelected(visible, selectedKeys),
        setQuery: (query: string) => setFilter(prev => ({ ...prev, query })),
        setStatus: (id: string) =>
            setFilter(prev => ({
                ...prev,
                status: statusFilterOf(id, prev.status),
            })),
        toggle: (key: string) => setMarked(toggleKey(selectedKeys, key)),
        toggleAll: () => setMarked(toggleAll(visible, selectedKeys)),
    };
};

export type PeopleFilterState = ReturnType<typeof usePeopleFilter>;
